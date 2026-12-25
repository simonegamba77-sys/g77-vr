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
        TextBox log; Label status, cart; bool lavora;
        public MainForm(bool tutto)
        {
            Text = "G77 Foto 360 - by Simone Gamba";
            Icon = Program.LoadIcon();
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(560, 740); MinimumSize = new Size(576, 740);
            BackColor = Color.FromArgb(28, 28, 30); ForeColor = Color.White;
            Font = new Font("Segoe UI", 10f);
            PictureBox pic = new PictureBox(); pic.Image = Program.LoadPng(); pic.SizeMode = PictureBoxSizeMode.Zoom;
            pic.SetBounds(24, 20, 76, 76); Controls.Add(pic);
            Label t = new Label(); t.Text = "G77 Foto 360"; t.Font = new Font("Segoe UI Semibold", 22f); t.AutoSize = true; t.Location = new Point(114, 20); Controls.Add(t);
            Label s = new Label(); s.Text = "by Simone Gamba"; s.ForeColor = Color.FromArgb(160, 160, 168); s.AutoSize = true; s.Location = new Point(117, 64); Controls.Add(s);
            cart = new Label(); cart.AutoEllipsis = true; cart.SetBounds(24, 104, 512, 22); cart.ForeColor = Color.FromArgb(200, 200, 208); Controls.Add(cart);
            int y = 134;
            AddButton("Metti le foto nel visore", "Collega il Quest con il cavo USB: entrano da sole nell'app", Color.FromArgb(10, 107, 224), ref y, delegate { InBg(MandaVisore); });
            AddButton("Migliora le foto con l'IA", "Toglie grana e sfocatura; gli originali restano come sono", Color.FromArgb(126, 58, 190), ref y, delegate { InBg(FaiMigliora); });
            AddButton("Guarda le foto sul PC", "Le stesse foto a 360 gradi nel browser", Color.FromArgb(58, 58, 60), ref y, delegate { try { Process.Start(Server.Pagina); Status("Aperto nel browser."); } catch (Exception ex) { Status("Errore: " + ex.Message); } });
            AddButton("Installa l'app sul Quest", "Mette l'icona G77 Foto 360 nella Libreria del visore", Color.FromArgb(58, 58, 60), ref y, delegate { InBg(InstallaApk); });
            AddButton("Cambia cartella delle foto", "Scegli da dove prendere le foto", Color.FromArgb(58, 58, 60), ref y, Cambia);
            status = new Label(); status.AutoSize = false; status.SetBounds(24, y + 2, 512, 22); status.ForeColor = Color.FromArgb(255, 214, 10); status.Text = "Pronto."; Controls.Add(status);
            log = new TextBox(); log.Multiline = true; log.ReadOnly = true; log.ScrollBars = ScrollBars.Vertical; log.BorderStyle = BorderStyle.None;
            log.BackColor = Color.FromArgb(18, 18, 20); log.ForeColor = Color.FromArgb(200, 200, 208); log.Font = new Font("Consolas", 9f);
            log.SetBounds(24, y + 28, 512, 740 - y - 62); log.Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right; Controls.Add(log);
            Label foot = new Label(); foot.Text = "G77 Foto 360 1.2  ·  by Simone Gamba"; foot.ForeColor = Color.FromArgb(130, 130, 138); foot.AutoSize = true;
            foot.Location = new Point(24, 740 - 26); foot.Anchor = AnchorStyles.Bottom | AnchorStyles.Left; Controls.Add(foot);
            Foto.Carica(); MostraCartella();
            Server.Arrivate = delegate (string n) { Log("Foto caricate nell'app: " + n); };
            string e = Server.Avvia(); if (e != null) { Status("Non riesco ad aprire il collegamento per le foto."); Log(e); }
            Log("Le foto restano sul tuo PC e nel tuo visore: non vengono messe su internet.");
            if (tutto) Shown += delegate { InBg(Tutto); };
        }
        void MostraCartella() { cart.Text = Foto.Cartella == null ? "Nessuna cartella scelta" : Foto.Cartella + "  ·  " + Foto.Lista().Count + " foto"; }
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
        void Tutto() { InstallaApk(); InBg(FaiMigliora); Thread.Sleep(800); MandaVisore(); }
        void FaiMigliora()
        {
            if (lavora) { Status("Sto gia' migliorando le foto."); return; }
            lavora = true; try { Migliora.Tutte(delegate (string s) { Status(s); Log(s); }); } finally { lavora = false; }
        }
        void MandaVisore()
        {
            string adb = FindAdb(); if (adb == null) { Status("Non trovo adb: installa Android Studio con l'SDK."); return; }
            string dev = FirstDevice(adb); if (dev == null) { Status("Nessun visore collegato con il cavo USB."); return; }
            string sh = "-s " + dev + " shell "; Log("Canale USB: " + Run(adb, "-s " + dev + " reverse tcp:" + Server.Visore + " tcp:" + Server.Porta) + " (porta " + Server.Porta + ")");
            /* il visore appoggiato dorme: lo si tiene sveglio solo finche' entrano le foto, poi torna come prima */
            Run(adb, sh + "input keyevent KEYCODE_WAKEUP"); Run(adb, sh + "am broadcast -a com.oculus.vrpowermanager.prox_close");
            try
            {
                Thread.Sleep(3000); Server.Azzera();
                Log(Run(adb, sh + "\"am start -a android.intent.action.VIEW -p com.oculus.browser -d '" + Program.URL + "?vr=1&pc=1&t=" + DateTime.Now.Ticks + "'\""));
                Status("App aperta nel visore: aspetto che chieda le foto..."); DateTime inizio = DateTime.Now; bool detto = false, scatto = false;
                while ((DateTime.Now - inizio).TotalMinutes < 25)
                {
                    Thread.Sleep(1500);
                    if (Server.Elenchi == 0)
                    {
                        if (!scatto && (DateTime.Now - inizio).TotalSeconds > 35) { scatto = true; Scatta(adb, dev); Status("Il visore non chiede le foto: indossalo e, se lo chiede, premi Consenti."); }
                        if ((DateTime.Now - inizio).TotalMinutes > 6) break; continue;
                    }
                    if (!detto) { detto = true; Log("Il visore e' collegato e sta prendendo le foto."); }
                    Status("Passate al visore: " + Server.Date + " foto e " + Server.DateMig + " migliorate.");
                    if ((DateTime.Now - Server.Ultima).TotalSeconds > 40 && !Migliora.InCorso) break;
                }
                Log(Server.Elenchi == 0 ? "Nessuna foto e' entrata nel visore." : "Finito: passate " + Server.Date + " foto e " + Server.DateMig + " migliorate."); Scatta(adb, dev);
                if (Server.Elenchi > 0) Status("Finito. Foto nel visore: " + (Server.NelVisore == "" ? Server.Date.ToString() : Server.NelVisore) + ".");
            }
            finally { Run(adb, sh + "am broadcast -a com.oculus.vrpowermanager.automation_disable"); }
        }
        /* immagine di quello che si vede nel visore, utile per capire un problema */
        void Scatta(string adb, string dev)
        {
            try
            {
                string d = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads\\G77 Foto 360"); Directory.CreateDirectory(d); string f = Path.Combine(d, "visore.png");
                Run(adb, "-s " + dev + " shell screencap -p /sdcard/g77_foto360.png"); Run(adb, "-s " + dev + " pull /sdcard/g77_foto360.png \"" + f + "\""); Run(adb, "-s " + dev + " shell rm /sdcard/g77_foto360.png"); Log("Immagine del visore: " + f);
            }
            catch (Exception e) { Log(e.Message); }
        }
        void InstallaApk()
        {
            string adb = FindAdb(); if (adb == null) { Status("Non trovo adb: installa Android Studio con l'SDK."); return; }
            string apk = Path.Combine(Program.AppDir(), "G77_Foto360.apk"); if (!File.Exists(apk)) { Status("Manca G77_Foto360.apk nella cartella del programma."); return; }
            string dev = FirstDevice(adb); if (dev == null) { Status("Nessun visore collegato con il cavo USB."); return; }
            Status("Installo l'app sul visore..."); string r = Run(adb, "-s " + dev + " install -r \"" + apk + "\"");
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

        string FirstDevice(string adb)
        {
            string outp = Run(adb, "devices");
            foreach (string line in outp.Split('\n'))
            {
                string l = line.Trim();
                if (l.EndsWith("\tdevice")) return l.Split('\t')[0];
            }
            if (outp.Contains("unauthorized")) Log("Il visore chiede il permesso: indossalo e premi Consenti al debug USB.");
            return null;
        }

    }

    // ---------------- Cartella delle foto ----------------
    class Voce { public int Id; public string Percorso, Nome, Chiave; public long Byte; }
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
        public static List<Voce> Lista()
        {
            List<string> l = new List<string>(); if (Cartella != null) Cerca(Cartella, l); l.Sort(StringComparer.CurrentCultureIgnoreCase); List<Voce> r = new List<Voce>();
            lock (noti) foreach (string f in l)
                {
                    FileInfo i = new FileInfo(f); int id = noti.IndexOf(f); if (id < 0) { id = noti.Count; noti.Add(f); }
                    Voce v = new Voce(); v.Id = id; v.Percorso = f; v.Nome = i.Name; v.Byte = i.Length;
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
        public const int Visore = 8777; /* porta vista dal visore, sempre uguale */ public static int Porta = 8777; public static string Pagina { get { return "http://localhost:" + Porta + "/foto360/?pc=1"; } } public static Action<string> Arrivate; static TcpListener t;
        /* contatori delle sole richieste che arrivano dall'app nel visore */
        public static int Elenchi, Date, DateMig; public static string NelVisore = ""; public static DateTime Ultima = DateTime.Now;
        public static void Azzera() { Elenchi = Date = DateMig = 0; NelVisore = ""; }
        public static string Avvia()
        {
            /* se la porta e' gia' usata da un altro programma si prende la successiva libera */
            string err = null; foreach (int p in new int[] { 8777, 48777, 48801, 49013, 0 }) try { t = new TcpListener(IPAddress.Loopback, p); t.ExclusiveAddressUse = true; t.Start(); Porta = ((IPEndPoint)t.LocalEndpoint).Port; err = null; break; } catch (Exception e) { t = null; err = e.Message; }
            if (t == null) return err;
            Thread h = new Thread(delegate () { while (true) { try { TcpClient c = t.AcceptTcpClient(); ThreadPool.QueueUserWorkItem(delegate { try { using (c) Rispondi(c); } catch { } }); } catch { Thread.Sleep(50); } } }); h.IsBackground = true; h.Start(); return null;
        }
        static string J(string s)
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
            bool vis = orig.StartsWith("https://"); if (vis && u != "/lista.json") Ultima = DateTime.Now;
            byte[] d = null; string tipo = "application/octet-stream"; int id;
            if (u == "/") { byte[] v = Encoding.ASCII.GetBytes("HTTP/1.1 302 Found\r\nLocation: /foto360/?pc=1\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"); n.Write(v, 0, v.Length); return; }
            if (u == "/lista.json")
            {
                if (vis) { if (Elenchi == 0) Ultima = DateTime.Now; Elenchi++; }
                StringBuilder b = new StringBuilder("{\"lavora\":" + (Migliora.InCorso ? "true" : "false") + ",\"foto\":["); bool primo = true;
                foreach (Voce v in Foto.Lista()) { if (!primo) b.Append(','); primo = false; b.Append("{\"i\":" + v.Id + ",\"n\":" + J(v.Nome) + ",\"s\":" + v.Byte + ",\"m\":" + (File.Exists(Foto.FileMigliore(v)) ? "\"" + v.Chiave + "\"" : "null") + "}"); }
                d = Encoding.ASCII.GetBytes(b.Append("]}").ToString()); tipo = "application/json";
            }
            else if (u.StartsWith("/foto/") && int.TryParse(u.Substring(6), out id)) { string f = Foto.Percorso(id); if (f != null && File.Exists(f)) { d = File.ReadAllBytes(f); if (vis) Interlocked.Increment(ref Date); } }
            else if (u.StartsWith("/migliorata/")) { string k = u.Substring(12); if (System.Text.RegularExpressions.Regex.IsMatch(k, "^[0-9A-F]{24}$")) { string f = Path.Combine(Migliora.Dir(), k + ".jpg"); if (File.Exists(f)) { d = File.ReadAllBytes(f); tipo = "image/jpeg"; if (vis) Interlocked.Increment(ref DateMig); } } }
            else if (u == "/fatto") { d = Encoding.ASCII.GetBytes("ok"); tipo = "text/plain"; if (vis && q.StartsWith("n=")) NelVisore = q.Substring(2); if (Arrivate != null && System.Text.RegularExpressions.Regex.IsMatch(q, "^n=[0-9]+$")) Arrivate(q.Substring(2)); }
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
        static Bitmap Leggi(string f)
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
        static Bitmap Disegna(Image i, int w, int h, bool grigio, Image sopra)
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
        static bool BiancoNero(Image i) { using (Bitmap p = Disegna(i, 48, 48, false, null)) { double s = 0; for (int y = 0; y < 48; y++) for (int x = 0; x < 48; x++) { Color c = p.GetPixel(x, y); s += Math.Abs(c.R - c.G) + Math.Abs(c.B - c.G); } return s / 2304 < 4; } }
        static void Pulisci(string d) { if (Directory.Exists(d)) foreach (string f in Directory.GetFiles(d)) try { File.Delete(f); } catch { } Directory.CreateDirectory(d); }
        public static void Tutte(Action<string> dico)
        {
            string ia = Path.Combine(Program.AppDir(), "ia"), exe = Path.Combine(ia, "realesrgan-ncnn-vulkan.exe"); if (!File.Exists(exe)) { dico("Manca la cartella \"ia\": reinstalla con G77_Foto360_Setup.exe."); return; }
            string dA = Path.Combine(Foto.Dati(), "lavoro_a"), dB = Path.Combine(Foto.Dati(), "lavoro_b"); InCorso = true; int ko = 0;
            try
            {
                List<Voce> tutte = Foto.Lista(), da = tutte.FindAll(delegate (Voce v) { return !File.Exists(Foto.FileMigliore(v)); }); int fatte = tutte.Count - da.Count; ImageCodecInfo jpg = Array.Find(ImageCodecInfo.GetImageEncoders(), delegate (ImageCodecInfo x) { return x.MimeType == "image/jpeg"; });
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
