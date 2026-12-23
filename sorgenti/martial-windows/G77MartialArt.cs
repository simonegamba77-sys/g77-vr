// G77 Martial Art - programma per Windows - by Simone Gamba
// Avvia la versione PC (anteprima), manda l'app al Meta Quest 3S e installa l'APK.
using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

namespace G77MartialArt
{
    static class Program
    {
        public const string URL = "https://simonegamba77-sys.github.io/g77-vr/martial/?vr=1";

        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            using (SplashForm s = new SplashForm()) { s.ShowDialog(); }
            Application.Run(new MainForm());
        }

        public static Image LoadPng()
        {
            Stream st = Assembly.GetExecutingAssembly().GetManifestResourceStream("G77_MartialArt.png");
            if (st != null) return Image.FromStream(st);
            string p = Path.Combine(AppDir(), "G77_MartialArt.png");
            return File.Exists(p) ? Image.FromFile(p) : null;
        }

        public static Icon LoadIcon()
        {
            try
            {
                Stream st = Assembly.GetExecutingAssembly().GetManifestResourceStream("G77_MartialArt.ico");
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
            using (Font f = new Font("Segoe UI Semibold", 24f)) g.DrawString("G77 Martial Art", f, Brushes.White, new RectangleF(0, 192, Width, 50), sf);
            using (Font f = new Font("Segoe UI", 13f)) using (Brush b = new SolidBrush(Color.FromArgb(150, 235, 235, 245))) g.DrawString("by Simone Gamba", f, b, new RectangleF(0, 242, Width, 30), sf);
        }
    }

    // ---------------- Finestra principale ----------------
    class MainForm : Form
    {
        TextBox log;
        Label status;
        public MainForm()
        {
            Text = "G77 Martial Art - by Simone Gamba";
            Icon = Program.LoadIcon();
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(560, 640); MinimumSize = new Size(560, 600);
            BackColor = Color.FromArgb(28, 28, 30); ForeColor = Color.White;
            Font = new Font("Segoe UI", 10f);

            PictureBox pic = new PictureBox(); pic.Image = Program.LoadPng(); pic.SizeMode = PictureBoxSizeMode.Zoom;
            pic.SetBounds(24, 22, 76, 76); Controls.Add(pic);
            Label t = new Label(); t.Text = "G77 Martial Art"; t.Font = new Font("Segoe UI Semibold", 22f); t.AutoSize = true; t.Location = new Point(114, 26); Controls.Add(t);
            Label s = new Label(); s.Text = "by Simone Gamba  ·  otto arti marziali per Meta Quest 3S"; s.ForeColor = Color.FromArgb(160, 160, 168); s.AutoSize = true; s.Location = new Point(117, 70); Controls.Add(s);

            int y = 122;
            AddButton("Gioca sul PC (anteprima)", "Si apre nel browser: mouse e tastiera, oppure Quest Link", Color.FromArgb(10, 132, 255), ref y, PlayPC);
            AddButton("Apri G77 Martial Art sul visore (USB)", "Il Meta Quest Browser si apre da solo sull'app", Color.FromArgb(48, 209, 88), ref y, OpenOnQuest);
            AddButton("Installa l'app sul Quest (APK)", "Mette l'icona G77 Martial Art nella Libreria del visore", Color.FromArgb(255, 159, 10), ref y, InstallApk);
            AddButton("Copia il link per il visore", Program.URL.Replace("?vr=1", ""), Color.FromArgb(58, 58, 60), ref y, CopyLink);

            status = new Label(); status.AutoSize = false; status.SetBounds(24, y + 4, 512, 22); status.ForeColor = Color.FromArgb(255, 214, 10); status.Text = "Pronto."; Controls.Add(status);
            log = new TextBox(); log.Multiline = true; log.ReadOnly = true; log.ScrollBars = ScrollBars.Vertical; log.BorderStyle = BorderStyle.None;
            log.BackColor = Color.FromArgb(18, 18, 20); log.ForeColor = Color.FromArgb(200, 200, 208); log.Font = new Font("Consolas", 9f);
            log.SetBounds(24, y + 30, 512, 640 - y - 64); log.Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right; Controls.Add(log);
            Label foot = new Label(); foot.Text = "G77 Martial Art 2.0  ·  by Simone Gamba"; foot.ForeColor = Color.FromArgb(110, 110, 118); foot.AutoSize = true;
            foot.Location = new Point(24, 640 - 26); foot.Anchor = AnchorStyles.Bottom | AnchorStyles.Left; Controls.Add(foot);
            Log("Guanto blu = mano sinistra, guanto rosso = mano destra.");
            Log("Sul visore: B/Y = pausa, grilletto = scegli, levetta destra = gira.");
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

        void PlayPC(object o, EventArgs e)
        {
            string html = Path.Combine(Program.AppDir(), "G77_MartialArt.html");
            if (!File.Exists(html)) { Status("Non trovo G77_MartialArt.html vicino al programma."); return; }
            try { Process.Start(html); Status("Aperto nel browser. Premi \"Prova sul PC\"."); } catch (Exception ex) { Status("Errore: " + ex.Message); }
        }

        void CopyLink(object o, EventArgs e)
        {
            try { Clipboard.SetText(Program.URL); Status("Link copiato: aprilo nel Meta Quest Browser."); } catch { Status(Program.URL); }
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

        void OpenOnQuest(object o, EventArgs e)
        {
            string adb = FindAdb();
            if (adb == null) { Status("Non trovo adb (Android SDK). Usa \"Copia il link\"."); return; }
            Status("Apro l'app sul visore...");
            new Thread(delegate ()
            {
                try
                {
                    string dev = FirstDevice(adb);
                    if (dev == null) { Status("Nessun visore collegato via USB."); return; }
                    Log(Run(adb, "-s " + dev + " shell am start -a android.intent.action.VIEW -d \"" + Program.URL + "\""));
                    Status("Fatto: metti il visore e premi \"Entra in VR\".");
                }
                catch (Exception ex) { Status("Errore: " + ex.Message); }
            }).Start();
        }

        void InstallApk(object o, EventArgs e)
        {
            string adb = FindAdb();
            if (adb == null) { Status("Non trovo adb: installa l'Android SDK con Android Studio."); return; }
            string apk = Path.Combine(Program.AppDir(), "G77_MartialArt.apk");
            if (!File.Exists(apk))
            {
                using (OpenFileDialog d = new OpenFileDialog())
                {
                    d.Title = "Scegli G77_MartialArt.apk (cartella PRONTI del progetto Android)"; d.Filter = "App Android (*.apk)|*.apk";
                    if (d.ShowDialog(this) != DialogResult.OK) return; apk = d.FileName;
                }
            }
            Status("Installo sul visore...");
            new Thread(delegate ()
            {
                try
                {
                    string dev = FirstDevice(adb);
                    if (dev == null) { Status("Nessun visore collegato via USB."); return; }
                    string r = Run(adb, "-s " + dev + " install -r \"" + apk + "\""); Log(r);
                    Status(r.Contains("Success") ? "Installata! Libreria > Origini sconosciute > G77 Martial Art" : "Installazione non riuscita (vedi sotto).");
                }
                catch (Exception ex) { Status("Errore: " + ex.Message); }
            }).Start();
        }
    }
}
