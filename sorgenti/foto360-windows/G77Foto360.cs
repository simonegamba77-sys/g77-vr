// G77 Foto 360 - programma per Windows - by Simone Gamba
// Mostra le foto della cartella sul PC e nel Meta Quest 3S (cavo USB) e le migliora con l'IA. Gli originali non vengono mai modificati.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

namespace G77Foto360
{
    static class Program
    {
        public const string URL = "https://simonegamba77-sys.github.io/g77-vr/foto360/";

        [STAThread]
        static void Main(string[] args)
        {
            if (args.Length == 4 && args[0] == "/provavista") { File.WriteAllText(Path.Combine(args[2], "richiesta.txt"), Scena.ProvaVista(args[1], args[2], File.ReadAllText(args[3]))); return; }
            if (args.Length == 3 && args[0] == "/provascena") { Scena.Prova(args[1], args[2]); return; }
            bool tutto = Array.IndexOf(args, "/tutto") >= 0;
            int p = Array.IndexOf(args, "/prova");
            if (p >= 0) { Foto.Cartella = args[p + 1]; Server.Avvia(); if (args.Length > p + 2) Migliora.Tutte(delegate (string s) { File.AppendAllText(args[p + 2], s + "\r\n"); }); Thread.Sleep(Timeout.Infinite); }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            using (SplashForm s = new SplashForm()) { s.ShowDialog(); }
            Application.Run(new MainForm(tutto));
        }

        public static Image LoadPng()
        {
            Stream st = Assembly.GetExecutingAssembly().GetManifestResourceStream("G77_Foto360.png");
            if (st != null) return Image.FromStream(st);
            string p = Path.Combine(AppDir(), "G77_Foto360.png");
            return File.Exists(p) ? Image.FromFile(p) : null;
        }

        public static Icon LoadIcon()
        {
            try
            {
                Stream st = Assembly.GetExecutingAssembly().GetManifestResourceStream("G77_Foto360.ico");
                if (st != null) return new Icon(st);
                return Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            }
            catch { return null; }
        }

        public static string AppDir() { return Path.GetDirectoryName(Application.ExecutablePath); }

        [DllImport("dwmapi.dll")]
        static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);
        public static void DarkTitle(IntPtr h)
        {
            try { int on = 1; if (DwmSetWindowAttribute(h, 20, ref on, 4) != 0) DwmSetWindowAttribute(h, 19, ref on, 4); } catch { }
        }
    }

    // ---------------- Splash "by Simone Gamba" in stile Apple ----------------
    class SplashForm : Form
    {
        System.Windows.Forms.Timer tm = new System.Windows.Forms.Timer();
        int tick = 0;
        Image logo;
        public SplashForm()
        {
            FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.CenterScreen;
            Size = new Size(520, 340); BackColor = Color.Black; ShowInTaskbar = false; Opacity = 0; DoubleBuffered = true;
            Icon = Program.LoadIcon(); logo = Program.LoadPng();
            tm.Interval = 20; tm.Tick += delegate
            {
                tick++;
                if (tick < 25) Opacity = tick / 25.0;
                else if (tick > 95 && tick < 120) Opacity = (120 - tick) / 25.0;
                else if (tick >= 120) { tm.Stop(); Close(); }
            };
            tm.Start();
        }
        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAliasGridFit;
            if (logo != null) g.DrawImage(logo, (Width - 130) / 2, 40, 130, 130);
            StringFormat sf = new StringFormat(); sf.Alignment = StringAlignment.Center;
            using (Font f = new Font("Segoe UI Semibold", 24f)) g.DrawString("G77 Foto 360", f, Brushes.White, new RectangleF(0, 192, Width, 50), sf);
            using (Font f = new Font("Segoe UI", 13f)) using (Brush b = new SolidBrush(Color.FromArgb(150, 235, 235, 245))) g.DrawString("by Simone Gamba", f, b, new RectangleF(0, 242, Width, 30), sf);
        }
    }

    // ---------------- Finestra principale ----------------
    class MainForm : Form
    {
        const string VERSIONE = "4.1"; TextBox log; Label status, cart; bool lavora;
        public MainForm(bool tutto)
        {
            Text = "G77 Foto 360 - by Simone Gamba"; avvioTutto = tutto;
            Icon = Program.LoadIcon();
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(560, 900); MinimumSize = new Size(576, 800);
            BackColor = Color.FromArgb(28, 28, 30); ForeColor = Color.White;
            Font = new Font("Segoe UI", 10f);
            PictureBox pic = new PictureBox(); pic.Image = Program.LoadPng(); pic.SizeMode = PictureBoxSizeMode.Zoom;
            pic.SetBounds(24, 20, 76, 76); Controls.Add(pic);
            Label t = new Label(); t.Text = "G77 Foto 360"; t.Font = new Font("Segoe UI Semibold", 22f); t.AutoSize = true; t.Location = new Point(114, 20); Controls.Add(t);
            Label s = new Label(); s.Text = "by Simone Gamba"; s.ForeColor = Color.FromArgb(160, 160, 168); s.AutoSize = true; s.Location = new Point(117, 64); Controls.Add(s);
            cart = new Label(); cart.AutoEllipsis = true; cart.SetBounds(24, 104, 512, 22); cart.ForeColor = Color.FromArgb(200, 200, 208); Controls.Add(cart);
            int y = 134;
            AddButton("Metti le foto nel visore", "Collega il Quest con il cavo USB: funziona anche se e' appoggiato", Color.FromArgb(10, 107, 224), ref y, delegate { InBg(MandaVisore); });
            AddButton("Migliora le foto con l'IA", "Toglie grana e sfocatura; gli originali restano come sono", Color.FromArgb(126, 58, 190), ref y, delegate { InBg(FaiMigliora); });
            AddButton("Ricostruisci tutto intorno", "L'IA completa cielo, lati e dietro. Premi di nuovo per fermare", Color.FromArgb(10, 122, 90), ref y, delegate { InBg(FaiScene); });
            AddButton("Guarda le foto sul PC", "Le stesse foto a 360 gradi nel browser", Color.FromArgb(58, 58, 60), ref y, delegate { try { Process.Start(Server.Pagina); Status("Aperto nel browser."); } catch (Exception ex) { Status("Errore: " + ex.Message); } });
            AddButton("Installa l'app sul Quest", "Mette l'icona G77 Foto 360 nella Libreria del visore", Color.FromArgb(58, 58, 60), ref y, delegate { InBg(InstallaApk); });
            AddButton("Cambia cartella delle foto", "Scegli da dove prendere le foto", Color.FromArgb(58, 58, 60), ref y, Cambia);
            AddButton("Aggiungi un'altra cartella", "Unisce altre foto a quelle che hai gia'", Color.FromArgb(58, 58, 60), ref y, delegate { using (FolderBrowserDialog d = new FolderBrowserDialog()) { d.Description = "Altra cartella di foto da aggiungere"; if (d.ShowDialog(this) == DialogResult.OK) { Foto.Aggiungi(d.SelectedPath); MostraCartella(); Status("Cartella aggiunta."); } } });
            AddButton("Solo a colori, oppure tutte", "Di norma si vedono solo le foto a colori: premi per cambiare", Color.FromArgb(58, 58, 60), ref y, delegate { Foto.SoloColori = !Foto.SoloColori; MostraCartella(); Status(Foto.SoloColori ? "Solo le foto a colori." : "Tutte le foto, anche in bianco e nero."); });
            status = new Label(); status.AutoSize = false; status.SetBounds(24, y + 2, 512, 22); status.ForeColor = Color.FromArgb(255, 214, 10); status.Text = "Pronto."; Controls.Add(status);
            log = new TextBox(); log.Multiline = true; log.ReadOnly = true; log.ScrollBars = ScrollBars.Vertical; log.BorderStyle = BorderStyle.None;
            log.BackColor = Color.FromArgb(18, 18, 20); log.ForeColor = Color.FromArgb(200, 200, 208); log.Font = new Font("Consolas", 9f);
            log.SetBounds(24, y + 28, 512, 900 - y - 62); log.Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right; Controls.Add(log);
            Label foot = new Label(); foot.Text = "G77 Foto 360 4.1  ·  by Simone Gamba"; foot.ForeColor = Color.FromArgb(130, 130, 138); foot.AutoSize = true;
            foot.Location = new Point(24, 900 - 26); foot.Anchor = AnchorStyles.Bottom | AnchorStyles.Left; Controls.Add(foot);
            /* a richiesta, a fine lavoro il PC si spegne: vale una volta sola */
            casella = new CheckBox(); casella.Text = "Spegni il PC alla fine"; casella.ForeColor = Color.White; casella.AutoSize = true; casella.Font = new Font("Segoe UI", 9.5f); casella.Location = new Point(368, 900 - 30); casella.Anchor = AnchorStyles.Bottom | AnchorStyles.Right;
            string sp = Path.Combine(Foto.Dati(), "spegni.txt"); casella.Checked = File.Exists(sp); casella.CheckedChanged += delegate { try { if (casella.Checked) File.WriteAllText(sp, "ok"); else File.Delete(sp); } catch (Exception ex) { Log(ex.Message); } }; Controls.Add(casella);
            Foto.Carica(); MostraCartella();
            Server.Arrivate = delegate (string n) { Log("Foto caricate nell'app: " + n); };
            string e = Server.Avvia(); if (e != null) { Status("Non riesco ad aprire il collegamento per le foto."); Log(e); }
            Log("Le foto restano sul tuo PC e nel tuo visore: non vengono messe su internet.");
            FormClosing += delegate { if (Scena.InCorso) Scena.Ferma(); };
            if (tutto) Shown += delegate { InBg(Tutto); };
            Shown += delegate { InBg(Aspetta); };
        }
        /* la prima volta si guardano tutte le foto per sapere quali sono a colori: si fa in sottofondo */
        void MostraCartella()
        {
            cart.Text = Foto.Cartella == null ? "Nessuna cartella scelta" : Foto.Cartella + "  ·  conto le foto..."; if (Foto.Cartella == null) return;
            InBg(delegate { string t = Foto.Cartella + (Foto.Altre().Count > 0 ? " + " + Foto.Altre().Count : "") + "  ·  " + Foto.Lista().Count + " foto" + (Foto.SoloColori ? ", " + Foto.Vista().Count + " a colori" : ""); for (int k = 0; k < 100 && !IsHandleCreated; k++) Thread.Sleep(100); BeginInvoke((MethodInvoker)delegate { cart.Text = t; }); });
        }
        void Cambia(object o, EventArgs e)
        {
            using (FolderBrowserDialog d = new FolderBrowserDialog())
            {
                d.Description = "Cartella delle foto da vedere a 360 gradi"; if (Foto.Cartella != null) d.SelectedPath = Foto.Cartella;
                if (d.ShowDialog(this) == DialogResult.OK) { Foto.Cartella = d.SelectedPath; Foto.Salva(); MostraCartella(); Status("Cartella cambiata."); }
            }
        }
        void InBg(ThreadStart f)
        {
            Thread t = new Thread(delegate () { try { f(); } catch (Exception ex) { Status("Errore: " + ex.Message); Log(ex.ToString()); } }); t.IsBackground = true; t.Start();
        }
        /* appena si ricollega il visore, le foto pronte partono da sole */
        void Aspetta()
        {
            string adb = FindAdb(); if (adb == null) return; bool cera = avvioTutto;
            for (; ; Thread.Sleep(15000))
            {
                if (passa) { cera = true; continue; }
                bool ce = Run(adb, "devices").Contains("\tdevice") && FirstDevice(adb) != null;
                if (ce && !cera) { Log("Visore collegato: copio le foto pronte."); try { MandaVisore(); } catch (Exception e) { Log("Copia nel visore: " + e.Message); ce = false; } }
                cera = ce;
            }
        }
        void Tutto() { InstallaApk(); MandaVisore(); FaiScene(); }
        bool spengo, avvioTutto; CheckBox casella;
        void FaiScene()
        {
            if (spengo) { spengo = false; Run(Path.Combine(Environment.SystemDirectory, "shutdown.exe"), "/a"); Status("Spegnimento annullato."); return; }
            if (Scena.InCorso) { Scena.Ferma(); Status("Mi fermo: riprendero' da qui."); return; }
            int fatte = 0;
            Scena.Tutte(delegate (string s) { Status(s); Log(s); }, delegate { if (++fatte % 5 == 0 && !passa) { string a = FindAdb(); if (a != null && FirstDevice(a) != null) InBg(MandaVisore); } });
            string adb = FindAdb(); if (fatte > 0 && adb != null && FirstDevice(adb) != null) { while (passa) Thread.Sleep(500); try { MandaVisore(); } catch (Exception e) { Log("Copia nel visore: " + e.Message); } }
            /* spegnimento a fine lavoro: vale una volta sola, solo se richiesto e solo se non e' stato fermato */
            string sp = Path.Combine(Foto.Dati(), "spegni.txt");
            if (File.Exists(sp) && Scena.Finite()) { BeginInvoke((MethodInvoker)delegate { casella.Checked = false; }); spengo = true; Status("Ho finito: spengo il PC tra 5 minuti. Per annullare premi il pulsante verde."); Run(Path.Combine(Environment.SystemDirectory, "shutdown.exe"), "/s /t 300 /c \"G77 Foto 360 ha finito: il PC si spegne tra 5 minuti. Per annullare premi il pulsante verde del programma.\""); }
        }
        void FaiMigliora()
        {
            if (lavora) { Status("Sto gia' migliorando le foto."); return; }
            lavora = true; try { Migliora.Tutte(delegate (string s) { Status(s); Log(s); }); } finally { lavora = false; }
        }
        const string PK = "it.g77.foto360", DENTRO = "/sdcard/Android/data/it.g77.foto360/files";
        /* copia foto e foto migliorate dentro l'app con il cavo: funziona anche con il visore appoggiato e spento */
        bool passa;
        static void Manda(string u, string chiave, byte[] d)
        {
            HttpWebRequest r = (HttpWebRequest)WebRequest.Create(u); r.Method = "PUT"; r.Proxy = null; r.KeepAlive = false; r.Timeout = 60000; r.ServicePoint.Expect100Continue = false; r.Headers["X-G77"] = chiave; r.ContentLength = d.Length;
            using (Stream s = r.GetRequestStream()) s.Write(d, 0, d.Length); using (r.GetResponse()) { }
        }
        void MandaVisore()
        {
            if (passa) { Status("Sto gia' copiando le foto nel visore."); return; }
            string adb = FindAdb(); if (adb == null) { Status("Non trovo adb: installa Android Studio con l'SDK."); return; }
            string dev = FirstDevice(adb); if (dev == null) { Status("Nessun visore collegato con il cavo USB."); return; }
            passa = true; string sh = "-s " + dev + " shell ";
            try
            {
                Run(adb, sh + "am broadcast -a com.oculus.vrpowermanager.automation_disable"); Run(adb, "-s " + dev + " reverse --remove tcp:8777");
                if (!Run(adb, sh + "dumpsys package " + PK).Contains("versionName=" + VERSIONE + "\n") && !Run(adb, sh + "dumpsys package " + PK).Contains("versionName=" + VERSIONE + "\r")) { InstallaApk(); if (!Run(adb, sh + "pm path " + PK).Contains("package:")) return; }
                /* l'app nel visore riceve le foto dal cavo e le salva nella sua memoria privata; la chiave segreta passa solo dal cavo */
                List<Voce> l = Foto.Vista(); if (Foto.SoloColori) l = l.FindAll(Scena.Pronta); /* nel visore solo foto gia' complete tutto intorno */
                if (l.Count == 0) { Log("Nel visore le foto nuove arrivano appena sono pronte le prime."); return; }
                int mig = 0, k = 0, scene = 0, uniche = 0; string chiave = Guid.NewGuid().ToString("N"); Run(adb, sh + "rm -rf " + DENTRO);
                string av = Run(adb, sh + "am start-foreground-service -n " + PK + "/.FotoService --es chiave " + chiave); Log(av); Thread.Sleep(1500);
                string porta = Run(adb, "-s " + dev + " forward tcp:0 tcp:8787").Trim(), u = "http://127.0.0.1:" + porta, conta = "", errore = "";
                try
                {
                    /* si copia solo quello che manca */
                    string ha = ""; for (int t = 0; ; t++) try { using (WebClient w = new WebClient()) { w.Proxy = null; ha = w.DownloadString(u + "/ha"); } break; } catch (WebException) { if (t == 9) throw; Thread.Sleep(1000); }
                    HashSet<string> gia = new HashSet<string>(ha.Split('\n')), visti = new HashSet<string>(); StringBuilder tieni = new StringBuilder(), b = new StringBuilder("{\"lavora\":false,\"foto\":[");
                    foreach (Voce v in l)
                    {
                        k++; string m = Foto.FileMigliore(v), sc = Scena.FilePronto(v); if (!File.Exists(m)) m = null; if (visti.Add(v.Chiave)) { uniche++; if (m != null) mig++; if (sc != null) scene++; }
                        string[,] f = { { v.Percorso, "foto/" + v.Chiave, "/foto/" }, { m, "migliorate/" + v.Chiave + ".jpg", "/migliorata/" }, { sc, "scene/" + v.Chiave + ".jpg", "/scena/" } };
                        for (int q = 0; q < 3; q++)
                        {
                            if (f[q, 0] == null) continue; tieni.Append(f[q, 1] + "\n"); if (gia.Contains(f[q, 1] + " " + new FileInfo(f[q, 0]).Length)) continue;
                            if (!Scena.InCorso) Status("Copio nel visore: " + k + " di " + l.Count); Manda(u + f[q, 2] + v.Chiave, chiave, File.ReadAllBytes(f[q, 0]));
                        }
                        b.Append((k > 1 ? "," : "") + "{\"i\":\"" + v.Chiave + "\",\"n\":" + Server.J(v.Nome) + ",\"s\":" + v.Byte + ",\"m\":" + (m != null ? "\"" + v.Chiave + "\"" : "null") + (sc != null ? Scena.Json(v) : "") + "}");
                    }
                    Manda(u + "/lista.json", chiave, Encoding.ASCII.GetBytes(b.Append("]}").ToString())); Manda(u + "/tieni", chiave, Encoding.ASCII.GetBytes(tieni.ToString()));
                    /* la prova che conta: l'app dice quante foto riesce davvero a leggere, e una foto riletta dev'essere identica */
                    using (WebClient w = new WebClient())
                    {
                        conta = w.DownloadString(u + "/conta").Trim(); int voci = w.DownloadString(u + "/lista.json").Split(new string[] { "\"i\":" }, StringSplitOptions.None).Length - 1; bool pagina = w.DownloadString(u + "/foto360/visore/").Contains("G77 Foto 360");
                        bool uguale = l.Count == 0 || Convert.ToBase64String(w.DownloadData(u + "/foto/" + l[l.Count - 1].Chiave)) == Convert.ToBase64String(File.ReadAllBytes(l[l.Count - 1].Percorso));
                        Log("L'app nel visore legge: " + conta + " (foto, migliorate, scenari) - elenco " + voci + " - pagina " + (pagina ? "ok" : "NO") + " - copia identica " + (uguale ? "ok" : "NO")); if (voci != l.Count || !pagina || !uguale) errore = "controllo finale non superato";
                    }
                }
                catch (Exception e) { errore = e.Message; }
                Run(adb, "-s " + dev + " forward --remove tcp:" + porta); bool ok = errore == "" && conta == uniche + " " + mig + " " + scene;
                string esito = ok ? "FATTO: " + l.Count + " foto e " + scene + " scenari nel visore, verificati." : "Le foto non sono arrivate tutte (vedi sotto)."; if (Scena.InCorso) Log(esito); else Status(esito);
                if (!ok) Log(errore + "\r\n" + Run(adb, sh + "logcat -d -t 40 -s G77Foto360:* AndroidRuntime:E ActivityManager:W"));
            }
            finally { passa = false; }
        }
        void InstallaApk()
        {
            string adb = FindAdb(); if (adb == null) { Status("Non trovo adb: installa Android Studio con l'SDK."); return; }
            string apk = Path.Combine(Program.AppDir(), "G77_Foto360.apk"); if (!File.Exists(apk)) { Status("Manca G77_Foto360.apk nella cartella del programma."); return; }
            string dev = FirstDevice(adb); if (dev == null) { Status("Nessun visore collegato con il cavo USB."); return; }
            Status("Installo l'app sul visore..."); if (Run(adb, "-s " + dev + " shell dumpsys activity activities").Contains(":8787/foto360/")) Run(adb, "-s " + dev + " shell am force-stop com.oculus.browser"); string r = Run(adb, "-s " + dev + " install -r \"" + apk + "\"");
            if (r.Contains("INSTALL_FAILED_UPDATE_INCOMPATIBLE")) { Run(adb, "-s " + dev + " uninstall it.g77.foto360"); r = Run(adb, "-s " + dev + " install \"" + apk + "\""); }
            Log(r); Status(r.Contains("Success") ? "Installata: Libreria > Origini sconosciute > G77 Foto 360" : "Installazione non riuscita (vedi sotto).");
        }

        protected override void OnHandleCreated(EventArgs e) { base.OnHandleCreated(e); Program.DarkTitle(Handle); }

        void AddButton(string title, string sub, Color col, ref int y, EventHandler click)
        {
            Button b = new Button(); b.FlatStyle = FlatStyle.Flat; b.FlatAppearance.BorderSize = 0; b.BackColor = col; b.ForeColor = Color.White;
            b.SetBounds(24, y, 512, 66); b.TextAlign = ContentAlignment.MiddleLeft; b.Padding = new Padding(14, 0, 0, 0);
            b.Text = title + "\n" + sub; b.Font = new Font("Segoe UI Semibold", 11f); b.Cursor = Cursors.Hand; b.Click += click;
            b.Paint += delegate (object o, PaintEventArgs pe)
            {
                pe.Graphics.SmoothingMode = SmoothingMode.AntiAlias; pe.Graphics.Clear(BackColor);
                using (GraphicsPath gp = Round(new Rectangle(0, 0, b.Width - 1, b.Height - 1), 14)) using (SolidBrush br = new SolidBrush(b.BackColor)) pe.Graphics.FillPath(br, gp);
                using (Font f1 = new Font("Segoe UI Semibold", 12f)) pe.Graphics.DrawString(title, f1, Brushes.White, 18, 10);
                using (Font f2 = new Font("Segoe UI", 9f)) using (SolidBrush br2 = new SolidBrush(Color.FromArgb(215, 255, 255, 255))) pe.Graphics.DrawString(sub, f2, br2, 19, 38);
            };
            Controls.Add(b); y += 78;
        }

        static GraphicsPath Round(Rectangle r, int rad)
        {
            GraphicsPath p = new GraphicsPath(); int d = rad * 2;
            p.AddArc(r.X, r.Y, d, d, 180, 90); p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90); p.AddArc(r.X, r.Bottom - d, d, d, 90, 90); p.CloseFigure(); return p;
        }

        void Log(string s)
        {
            if (InvokeRequired) { BeginInvoke(new Action<string>(Log), s); return; }
            log.AppendText(s + Environment.NewLine);
        }
        void Status(string s)
        {
            if (InvokeRequired) { BeginInvoke(new Action<string>(Status), s); return; }
            status.Text = s;
        }

        static string FindAdb()
        {
            string[] c = new string[] {
                Path.Combine(Environment.GetEnvironmentVariable("LOCALAPPDATA") ?? "", @"Android\Sdk\platform-tools\adb.exe"),
                Path.Combine(Environment.GetEnvironmentVariable("ANDROID_HOME") ?? "", @"platform-tools\adb.exe"),
                Path.Combine(Environment.GetEnvironmentVariable("ANDROID_SDK_ROOT") ?? "", @"platform-tools\adb.exe"),
                @"D:\Android\Sdk\platform-tools\adb.exe",
                Path.Combine(Program.AppDir(), @"platform-tools\adb.exe"),
                Path.Combine(Program.AppDir(), "adb.exe")
            };
            foreach (string p in c) if (p.Length > 12 && File.Exists(p)) return p;
            string path = Environment.GetEnvironmentVariable("PATH") ?? "";
            foreach (string d in path.Split(';')) { try { string p = Path.Combine(d.Trim(), "adb.exe"); if (File.Exists(p)) return p; } catch { } }
            return null;
        }

        string Run(string exe, string args)
        {
            ProcessStartInfo psi = new ProcessStartInfo(exe, args);
            psi.UseShellExecute = false; psi.CreateNoWindow = true; psi.RedirectStandardOutput = true; psi.RedirectStandardError = true;
            using (Process p = Process.Start(psi))
            {
                string o = p.StandardOutput.ReadToEnd() + p.StandardError.ReadToEnd();
                p.WaitForExit(120000);
                return o.Trim();
            }
        }

        /* solo un visore Quest: telefoni e altri dispositivi collegati non si toccano */
        const string VISORI = @"Quest|oculus|product:(hollywood|eureka|panther|seacliff|monterey)";
        string FirstDevice(string adb)
        {
            string outp = Run(adb, "devices -l");
            foreach (string line in outp.Split('\n'))
            {
                string l = line.Trim();
                if (System.Text.RegularExpressions.Regex.IsMatch(l, @"^\S+\s+device\s") && System.Text.RegularExpressions.Regex.IsMatch(l, VISORI, System.Text.RegularExpressions.RegexOptions.IgnoreCase)) return System.Text.RegularExpressions.Regex.Split(l, @"\s+")[0];
            }
            if (outp.Contains("unauthorized")) Log("Il visore chiede il permesso: indossalo e premi Consenti al debug USB.");
            return null;
        }

    }

    // ---------------- Cartella delle foto ----------------
    class Voce { public int Turno; public int Id; public string Percorso, Nome, Chiave; public long Byte; }
    static class Foto
    {
        public static string Cartella; static List<string> noti = new List<string>();
        public static string Dati() { string d = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "G77 Foto 360"); Directory.CreateDirectory(d); return d; }
        public static void Carica()
        {
            string f = Path.Combine(Dati(), "cartella.txt"); if (File.Exists(f)) { string c = File.ReadAllText(f).Trim(); if (Directory.Exists(c)) { Cartella = c; return; } }
            Cartella = Directory.Exists(@"E:\foto epoca") ? @"E:\foto epoca" : Environment.GetFolderPath(Environment.SpecialFolder.MyPictures);
        }
        public static void Salva() { File.WriteAllText(Path.Combine(Dati(), "cartella.txt"), Cartella); }
        static void Cerca(string d, List<string> l)
        {
            try
            {
                foreach (string f in Directory.GetFiles(d)) if (Array.IndexOf(new string[] { ".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif", ".avif" }, Path.GetExtension(f).ToLowerInvariant()) >= 0) l.Add(f);
                foreach (string s in Directory.GetDirectories(d)) Cerca(s, l);
            }
            catch (UnauthorizedAccessException) { }
            catch (IOException) { }
        }
        /* altre cartelle da unire alla principale (una per riga) */
        static string FileAltre() { return Path.Combine(Dati(), "altre_cartelle.txt"); }
        public static List<string> Altre() { List<string> r = new List<string>(); if (File.Exists(FileAltre())) foreach (string c in File.ReadAllLines(FileAltre())) if (c.Trim() != "" && Directory.Exists(c.Trim())) r.Add(c.Trim()); return r; }
        public static void Aggiungi(string c) { List<string> r = Altre(); if (r.FindIndex(delegate (string x) { return string.Equals(x, c, StringComparison.OrdinalIgnoreCase); }) < 0) r.Add(c); File.WriteAllLines(FileAltre(), r.ToArray()); }
        static string FileSolo() { return Path.Combine(Dati(), "solo_colori.txt"); }
        public static bool SoloColori { get { return !File.Exists(FileSolo()) || File.ReadAllText(FileSolo()).Trim() != "0"; } set { File.WriteAllText(FileSolo(), value ? "1" : "0"); } }
        /* le foto da vedere: di norma solo quelle a colori. Le altre restano sul PC, non si cancella niente */
        static Dictionary<string, bool> acolori;
        public static List<Voce> Vista()
        {
            List<Voce> l = Lista(); if (!SoloColori) return l; string f = Path.Combine(Dati(), "a_colori3.txt");
            lock (noti)
            {
                if (acolori == null) { acolori = new Dictionary<string, bool>(); if (File.Exists(f)) foreach (string r in File.ReadAllLines(f)) if (r.Length == 26) acolori[r.Substring(0, 24)] = r[25] == '1'; }
                return l.FindAll(delegate (Voce v) { bool c; if (!acolori.TryGetValue(v.Chiave, out c)) { try { c = Scena.AColori(v); } catch { return false; } if (Scena.DaVedere(v)) return c; acolori[v.Chiave] = c; File.AppendAllText(f, v.Chiave + (c ? " 1" : " 0") + "\r\n"); } return c; });
            }
        }
        /* la stessa foto copiata in due cartelle conta una volta sola; quelle di Mozzo passano davanti, poi Bergamo */
        static HashSet<string> prime = new HashSet<string>();
        static List<string> Unici(List<string> l)
        {
            Dictionary<string, string> visti = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase); List<string> r = new List<string>(), corti = new List<string>(l); HashSet<string> p = new HashSet<string>(), tieni = new HashSet<string>();
            corti.Sort(delegate (string a, string b) { return a.Length.CompareTo(b.Length); });
            foreach (string f in corti) { string k = Path.GetFileName(f) + "|" + new FileInfo(f).Length, c; if (!visti.TryGetValue(k, out c)) { visti[k] = c = f; tieni.Add(f); } if (f.IndexOf("mozzo", StringComparison.OrdinalIgnoreCase) >= 0) p.Add(c); }
            foreach (string f in l) if (tieni.Contains(f)) r.Add(f); prime = p; return r;
        }
        public static List<Voce> Lista()
        {
            List<string> l = new List<string>(); if (Cartella != null) Cerca(Cartella, l); foreach (string a in Altre()) { List<string> n = new List<string>(); Cerca(a, n); foreach (string x in n) if (!l.Contains(x)) l.Add(x); } l.Sort(StringComparer.CurrentCultureIgnoreCase); l = Unici(l); List<Voce> r = new List<Voce>();
            lock (noti) foreach (string f in l)
                {
                    FileInfo i = new FileInfo(f); int id = noti.IndexOf(f); if (id < 0) { id = noti.Count; noti.Add(f); }
                    Voce v = new Voce(); v.Id = id; v.Percorso = f; v.Nome = i.Name; v.Byte = i.Length; v.Turno = prime.Contains(f) || System.Text.RegularExpressions.Regex.IsMatch(i.Name, "crocette|dorotina|masnada", System.Text.RegularExpressions.RegexOptions.IgnoreCase) ? 0 : System.Text.RegularExpressions.Regex.IsMatch(i.Name, @"bergamo|atalanta|balzer|porta nuova|san vigilio|s\.? ?marco|ospedale maggiore|piazza (alpini|garibaldi)|piazzale alpini|(^|[^a-z])bg([^a-z]|$)", System.Text.RegularExpressions.RegexOptions.IgnoreCase) ? 1 : 2;
                    using (System.Security.Cryptography.SHA1 h = System.Security.Cryptography.SHA1.Create()) v.Chiave = BitConverter.ToString(h.ComputeHash(Encoding.UTF8.GetBytes(f + "|" + i.Length + "|" + i.LastWriteTimeUtc.Ticks))).Replace("-", "").Substring(0, 24);
                    r.Add(v);
                }
            return r;
        }
        public static string Percorso(int id) { lock (noti) return id >= 0 && id < noti.Count ? noti[id] : null; }
        public static string FileMigliore(Voce v) { return Path.Combine(Migliora.Dir(), v.Chiave + ".jpg"); }
    }

    // ---------------- Piccolo server: risponde solo a questo PC (e al visore attraverso il cavo USB) ----------------
    static class Server
    {
        public const int Visore = 8777; /* porta vista dal visore, sempre uguale */ public static int Porta = 8777; public static string Pagina { get { return "http://localhost:" + Porta + "/foto360/visore/"; } } public static Action<string> Arrivate; static TcpListener t;
        public static string Avvia()
        {
            /* se la porta e' gia' usata da un altro programma si prende la successiva libera */
            string err = null; foreach (int p in new int[] { 8777, 48777, 48801, 49013, 0 }) try { t = new TcpListener(IPAddress.Loopback, p); t.ExclusiveAddressUse = true; t.Start(); Porta = ((IPEndPoint)t.LocalEndpoint).Port; err = null; break; } catch (Exception e) { t = null; err = e.Message; }
            if (t == null) return err;
            Thread h = new Thread(delegate () { while (true) { try { TcpClient c = t.AcceptTcpClient(); ThreadPool.QueueUserWorkItem(delegate { try { using (c) Rispondi(c); } catch { } }); } catch { Thread.Sleep(50); } } }); h.IsBackground = true; h.Start(); return null;
        }
        public static string J(string s)
        {
            StringBuilder b = new StringBuilder("\""); foreach (char c in s) { if (c == '"' || c == '\\') b.Append('\\').Append(c); else if (c < 32 || c > 126) b.Append("\\u" + ((int)c).ToString("x4")); else b.Append(c); }
            return b.Append('"').ToString();
        }
        static void Rispondi(TcpClient c)
        {
            c.ReceiveTimeout = 15000; c.SendTimeout = 60000; NetworkStream n = c.GetStream(); StreamReader r = new StreamReader(n, Encoding.ASCII); string riga = r.ReadLine(); if (riga == null) return;
            string host = "", orig = "", l; while (!string.IsNullOrEmpty(l = r.ReadLine())) { string m = l.ToLowerInvariant(); if (m.StartsWith("host:")) host = m.Substring(5).Trim(); if (m.StartsWith("origin:")) orig = l.Substring(7).Trim(); }
            string[] p = riga.Split(' '); if (p.Length < 2) return; string u = Uri.UnescapeDataString(p[1].Split('?')[0]), q = p[1].Contains("?") ? p[1].Substring(p[1].IndexOf('?') + 1) : "";
            bool mia = orig == "" || orig == "https://simonegamba77-sys.github.io" || orig == "http://localhost:" + Porta || orig == "http://127.0.0.1:" + Porta;
            bool ospite = host == "localhost:" + Porta || host == "127.0.0.1:" + Porta || host == "localhost:" + Visore || host == "127.0.0.1:" + Visore;
            if (!ospite || !mia) { Manda(n, "403 Forbidden", "text/plain", Encoding.ASCII.GetBytes("no"), "", p[0]); return; }
            if (p[0] == "OPTIONS") { Manda(n, "204 No Content", "text/plain", new byte[0], orig, p[0]); return; }
            byte[] d = null; string tipo = "application/octet-stream"; int id;
            if (u == "/") { byte[] v = Encoding.ASCII.GetBytes("HTTP/1.1 302 Found\r\nLocation: /foto360/visore/\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"); n.Write(v, 0, v.Length); return; }
            if (u == "/lista.json")
            {
                StringBuilder b = new StringBuilder("{\"lavora\":" + (Migliora.InCorso || Scena.InCorso ? "true" : "false") + ",\"foto\":["); bool primo = true;
                foreach (Voce v in Foto.Vista()) { if (!primo) b.Append(','); primo = false; b.Append("{\"i\":" + v.Id + ",\"n\":" + J(v.Nome) + ",\"s\":" + v.Byte + ",\"m\":" + (File.Exists(Foto.FileMigliore(v)) ? "\"" + v.Chiave + "\"" : "null") + Scena.Json(v) + "}"); }
                d = Encoding.ASCII.GetBytes(b.Append("]}").ToString()); tipo = "application/json";
            }
            else if (u.StartsWith("/foto/") && int.TryParse(u.Substring(6), out id)) { string f = Foto.Percorso(id); if (f != null && File.Exists(f)) { d = File.ReadAllBytes(f); } }
            else if (u.StartsWith("/migliorata/")) { string k = u.Substring(12); if (System.Text.RegularExpressions.Regex.IsMatch(k, "^[0-9A-F]{24}$")) { string f = Path.Combine(Migliora.Dir(), k + ".jpg"); if (File.Exists(f)) { d = File.ReadAllBytes(f); tipo = "image/jpeg"; } } }
            else if (u.StartsWith("/scena/")) { string k = u.Substring(7); if (System.Text.RegularExpressions.Regex.IsMatch(k, "^[0-9A-F]{24}$")) { string f = Path.Combine(Scena.Dir(), k + ".jpg"); if (File.Exists(f)) { d = File.ReadAllBytes(f); tipo = "image/jpeg"; } } }
            else if (u == "/fatto") { d = Encoding.ASCII.GetBytes("ok"); tipo = "text/plain"; if (Arrivate != null && System.Text.RegularExpressions.Regex.IsMatch(q, "^n=[0-9]+$")) Arrivate(q.Substring(2)); }
            else
            {
                string radice = Path.GetFullPath(Path.Combine(Program.AppDir(), "web")) + Path.DirectorySeparatorChar, f = Path.GetFullPath(Path.Combine(radice, u.TrimStart('/').Replace('/', Path.DirectorySeparatorChar)));
                if (f.StartsWith(radice, StringComparison.OrdinalIgnoreCase)) { if (Directory.Exists(f)) f = Path.Combine(f, "index.html"); if (File.Exists(f)) { d = File.ReadAllBytes(f); string e = Path.GetExtension(f).ToLowerInvariant(); tipo = e == ".html" ? "text/html; charset=utf-8" : e == ".js" || e == ".mjs" ? "text/javascript; charset=utf-8" : e == ".wasm" ? "application/wasm" : e == ".png" ? "image/png" : e == ".json" ? "application/json" : tipo; } }
            }
            if (d == null) Manda(n, "404 Not Found", "text/plain", Encoding.ASCII.GetBytes("non trovato"), orig, p[0]); else Manda(n, "200 OK", tipo, d, orig, p[0]);
        }
        static void Manda(NetworkStream n, string stato, string tipo, byte[] d, string orig, string metodo)
        {
            string h = "HTTP/1.1 " + stato + "\r\nContent-Type: " + tipo + "\r\nContent-Length: " + d.Length + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n";
            if (orig != "") h += "Access-Control-Allow-Origin: " + orig + "\r\nVary: Origin\r\nAccess-Control-Allow-Private-Network: true\r\nAccess-Control-Allow-Local-Network: true\r\n";
            byte[] b = Encoding.ASCII.GetBytes(h + "\r\n"); n.Write(b, 0, b.Length); if (metodo != "HEAD") n.Write(d, 0, d.Length); n.Flush();
        }
    }

    // ---------------- Foto migliorate con Real-ESRGAN sulla scheda video: copie a parte, gli originali non si toccano ----------------
    static class Migliora
    {
        public static bool InCorso; const int Dentro = 1024, Fuori = 3072;
        public static string Dir() { string d = Path.Combine(Foto.Dati(), "migliorate"); Directory.CreateDirectory(d); return d; }
        public static Bitmap Leggi(string f)
        {
            Bitmap b; using (MemoryStream m = new MemoryStream(File.ReadAllBytes(f))) using (Image i = Image.FromStream(m))
            {
                RotateFlipType g = RotateFlipType.RotateNoneFlipNone;
                try { switch (BitConverter.ToUInt16(i.GetPropertyItem(0x112).Value, 0)) { case 2: g = RotateFlipType.RotateNoneFlipX; break; case 3: g = RotateFlipType.Rotate180FlipNone; break; case 4: g = RotateFlipType.Rotate180FlipX; break; case 5: g = RotateFlipType.Rotate90FlipX; break; case 6: g = RotateFlipType.Rotate90FlipNone; break; case 7: g = RotateFlipType.Rotate270FlipX; break; case 8: g = RotateFlipType.Rotate270FlipNone; break; } } catch { }
                b = Disegna(i, i.Width, i.Height, false, null); b.RotateFlip(g);
            }
            return b;
        }
        /* ridimensiona; "grigio" tiene neutro il bianco e nero; "sopra" mescola un po' dell'originale per lasciare la sua materia */
        public static Bitmap Disegna(Image i, int w, int h, bool grigio, Image sopra)
        {
            Bitmap b = new Bitmap(w, h, PixelFormat.Format24bppRgb);
            using (Graphics g = Graphics.FromImage(b))
            {
                g.Clear(Color.White); g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                for (int k = 0; k < 2; k++)
                {
                    Image s = k == 0 ? i : sopra; if (s == null) break; ColorMatrix m = new ColorMatrix(); if (grigio) for (int c = 0; c < 3; c++) { m[0, c] = .299f; m[1, c] = .587f; m[2, c] = .114f; }
                    if (k == 1) m.Matrix33 = .15f;
                    using (ImageAttributes a = new ImageAttributes()) { a.SetColorMatrix(m); a.SetWrapMode(WrapMode.TileFlipXY); g.DrawImage(s, new Rectangle(0, 0, w, h), 0, 0, s.Width, s.Height, GraphicsUnit.Pixel, a); }
                }
            }
            return b;
        }
        public static bool BiancoNero(Image i) { using (Bitmap p = Disegna(i, 48, 48, false, null)) { double s = 0; for (int y = 0; y < 48; y++) for (int x = 0; x < 48; x++) { Color c = p.GetPixel(x, y); s += Math.Abs(c.R - c.G) + Math.Abs(c.B - c.G); } return s / 2304 < 4; } }
        public static void Pulisci(string d) { if (Directory.Exists(d)) foreach (string f in Directory.GetFiles(d)) try { File.Delete(f); } catch { } Directory.CreateDirectory(d); }
        public static void Tutte(Action<string> dico) { Queste(dico, Foto.Vista()); }
        public static void Queste(Action<string> dico, List<Voce> tutte)
        {
            string ia = Path.Combine(Program.AppDir(), "ia"), exe = Path.Combine(ia, "realesrgan-ncnn-vulkan.exe"); if (!File.Exists(exe)) { dico("Manca la cartella \"ia\": reinstalla con G77_Foto360_Setup.exe."); return; }
            string dA = Path.Combine(Foto.Dati(), "lavoro_a"), dB = Path.Combine(Foto.Dati(), "lavoro_b"); InCorso = true; int ko = 0;
            try
            {
                List<Voce> da = tutte.FindAll(delegate (Voce v) { return !File.Exists(Foto.FileMigliore(v)); }); int fatte = tutte.Count - da.Count; ImageCodecInfo jpg = Array.Find(ImageCodecInfo.GetImageEncoders(), delegate (ImageCodecInfo x) { return x.MimeType == "image/jpeg"; });
                for (int k = 0; k < da.Count; k += 6)
                {
                    dico("Miglioro le foto: " + fatte + " di " + tutte.Count + " pronte..."); Pulisci(dA); Pulisci(dB); List<Voce> g = da.GetRange(k, Math.Min(6, da.Count - k));
                    foreach (Voce v in g) try
                        {
                            if (Path.GetExtension(v.Percorso).ToLowerInvariant() == ".webp") { File.Copy(v.Percorso, Path.Combine(dA, v.Chiave + ".webp")); continue; }
                            using (Bitmap b = Leggi(v.Percorso)) { double z = Math.Min(1.0, (double)Dentro / Math.Max(b.Width, b.Height)); using (Bitmap s = Disegna(b, Math.Max(1, (int)Math.Round(b.Width * z)), Math.Max(1, (int)Math.Round(b.Height * z)), false, null)) s.Save(Path.Combine(dA, v.Chiave + ".png"), ImageFormat.Png); }
                        }
                        catch (Exception e) { dico("Non leggo " + v.Nome + ": " + e.Message); }
                    ProcessStartInfo i = new ProcessStartInfo(exe, "-i \"" + dA + "\" -o \"" + dB + "\" -n realesrgan-x4plus -s 4 -f jpg"); i.WorkingDirectory = ia; i.UseShellExecute = false; i.CreateNoWindow = true; i.RedirectStandardError = true; string err = "";
                    using (Process p = Process.Start(i)) { p.ErrorDataReceived += delegate (object o, DataReceivedEventArgs e) { if (e.Data != null && !e.Data.Contains("%") && err.Length < 1500) err += e.Data + "\r\n"; }; p.BeginErrorReadLine(); p.WaitForExit(); }
                    int buone = 0;
                    foreach (Voce v in g)
                    {
                        string f = Path.Combine(dB, v.Chiave + ".jpg"); if (!File.Exists(f)) { ko++; continue; }
                        try
                        {
                            Bitmap o = null; try { if (!v.Percorso.ToLowerInvariant().EndsWith(".webp")) o = Leggi(v.Percorso); } catch { }
                            using (Bitmap m = Leggi(f))
                            {
                                double z = Math.Min(1.0, (double)Fuori / Math.Max(m.Width, m.Height)); string tmp = Foto.FileMigliore(v) + ".tmp";
                                using (Bitmap r = Disegna(m, (int)Math.Round(m.Width * z), (int)Math.Round(m.Height * z), BiancoNero(o == null ? m : o), o)) using (EncoderParameters q = new EncoderParameters(1)) { q.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, 91L); r.Save(tmp, jpg, q); }
                                File.Move(tmp, Foto.FileMigliore(v)); buone++; fatte++;
                            }
                            if (o != null) o.Dispose();
                        }
                        catch (Exception e) { ko++; dico("Errore su " + v.Nome + ": " + e.Message); }
                    }
                    if (buone == 0 && k == 0) { dico("La scheda video non riesce a usare l'IA: " + err); return; }
                }
                dico("Foto migliorate: " + fatte + " su " + tutte.Count + (ko > 0 ? " (" + ko + " non riuscite)" : "") + ".");
            }
            finally { InCorso = false; Pulisci(dA); Pulisci(dB); }
        }
    }
}
