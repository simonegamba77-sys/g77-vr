// G77 Foto 360 - scenario ricostruito tutto intorno alla foto - by Simone Gamba
// Krea 2 Turbo + LoRA 360 outpaint con stable-diffusion.cpp, tutto sul PC. Gli originali non vengono mai modificati.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;

namespace G77Foto360
{
    static class Scena
    {
        const int W = 1536, H = 768;
        /* il PC resta acceso finche' si ricostruisce (lo schermo puo' spegnersi) */
        [DllImport("kernel32.dll")] static extern uint SetThreadExecutionState(uint f);
        public static bool InCorso;
        static volatile bool stop;
        static Process ora;

        public static string Dir() { string d = Path.Combine(Foto.Dati(), "scene"); Directory.CreateDirectory(d); return d; }
        public static string FilePronto(Voce v)
        {
            string f = Path.Combine(Dir(), v.Chiave + ".jpg");
            return File.Exists(f) && File.Exists(Path.ChangeExtension(f, ".txt")) ? f : null;
        }
        /* pezzo dell'elenco per l'app: chiave dello scenario, ritaglio della foto e apertura */
        /* ritaglio della foto: toglie solo le cornici bianche o nere, senza toccare il file. Si calcola una volta sola */
        static Dictionary<string, string> tagli;
        public static string Json(Voce v)
        {
            string f = Path.Combine(Foto.Dati(), "ritagli.txt"), r;
            lock (Dir2)
            {
                if (tagli == null) { tagli = new Dictionary<string, string>(); if (File.Exists(f)) foreach (string x in File.ReadAllLines(f)) if (x.Length > 26 && x[24] == ' ') tagli[x.Substring(0, 24)] = x.Substring(25); }
                if (!tagli.TryGetValue(v.Chiave, out r))
                {
                    try { double[] m; using (Bitmap b = Leggibile(v)) m = Margine(b); string[] q = new string[4]; for (int i = 0; i < 4; i++) q[i] = m[i].ToString("0.00000", CultureInfo.InvariantCulture); r = string.Join(",", q); }
                    catch { r = "0,0,1,1"; }
                    tagli[v.Chiave] = r; try { File.AppendAllText(f, v.Chiave + " " + r + "\r\n"); } catch { }
                }
            }
            return ",\"k\":\"" + v.Chiave + "\",\"r\":[" + r + "]";
        }
        static readonly object Dir2 = new object();
        static Bitmap Leggibile(Voce v) { try { return Migliora.Leggi(v.Percorso); } catch { return Migliora.Leggi(Foto.FileMigliore(v)); } }
        /* motori rimasti accesi da una chiusura brusca: occupano la scheda video e rallentano tutto. Solo i nostri, riconosciuti dalla cartella */
        public static void Ripulisci()
        {
            string a = Path.GetFullPath(Cartella()), b = Path.GetFullPath(Path.Combine(Program.AppDir(), "ia"));
            foreach (string n in new string[] { "sd-cli", "llama-mtmd-cli", "realesrgan-ncnn-vulkan" }) foreach (Process p in Process.GetProcessesByName(n))
                    try { string f = p.MainModule.FileName; if (f.StartsWith(a, StringComparison.OrdinalIgnoreCase) || f.StartsWith(b, StringComparison.OrdinalIgnoreCase)) { p.Kill(); p.WaitForExit(5000); } } catch { }
        }
        public static void Ferma() { stop = true; try { if (ora != null) ora.Kill(); } catch { } }

        // ---------------- motore e modelli ----------------
        static string Cartella()
        {
            string n = Path.Combine(Foto.Dati(), "ia_cartella.txt");
            if (File.Exists(n)) { string c = File.ReadAllText(n).Trim('\uFEFF', ' ', '\r', '\n'); if (Directory.Exists(c)) return c; }
            DriveInfo m = null;
            foreach (DriveInfo d in DriveInfo.GetDrives())
                if (d.DriveType == DriveType.Fixed && d.IsReady && d.AvailableFreeSpace > 20L << 30 && (m == null || d.AvailableFreeSpace > m.AvailableFreeSpace)) m = d;
            if (m == null) throw new Exception("servono almeno 20 GB liberi su un disco");
            string x = Path.Combine(m.Name, "G77 IA Scenari"); Directory.CreateDirectory(x); File.WriteAllText(n, x); return x;
        }
        static string Sys(string f) { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), f); }
        static int Esegui(string exe, string arg, string dir, StringBuilder o)
        {
            ProcessStartInfo i = new ProcessStartInfo(exe, arg);
            i.UseShellExecute = false; i.CreateNoWindow = true; i.RedirectStandardError = true; i.RedirectStandardOutput = true;
            if (dir != null) i.WorkingDirectory = dir;
            using (Process p = new Process())
            {
                p.StartInfo = i;
                DataReceivedEventHandler h = delegate (object a, DataReceivedEventArgs e) { if (e.Data != null) lock (o) if (o.Length < 200000) o.AppendLine(e.Data); };
                p.OutputDataReceived += h; p.ErrorDataReceived += h; p.Start(); ora = p;
                try { p.PriorityClass = ProcessPriorityClass.BelowNormal; } catch { }
                p.BeginOutputReadLine(); p.BeginErrorReadLine(); if (!p.WaitForExit(20 * 60000)) { try { p.Kill(); } catch { } p.WaitForExit(5000); ora = null; return -99; } p.WaitForExit(); ora = null; return p.ExitCode;
            }
        }
        static void Scarica(string url, string f, long byt, string nome, Action<string> dico)
        {
            if (File.Exists(f + ".ok") && File.Exists(f)) return;
            dico("Scarico una volta sola: " + nome + (byt > 0 ? " (" + byt / 1000000 + " MB)" : "") + "...");
            StringBuilder o = new StringBuilder();
            int c = Esegui(Sys("curl.exe"), "-L --fail -sS --retry 20 --retry-delay 5 -C - -o \"" + f + "\" \"" + url + "\"", null, o);
            if (stop) throw new OperationCanceledException();
            bool giusto = File.Exists(f) && (byt > 0 ? new FileInfo(f).Length == byt : c == 0);
            if (!giusto) throw new Exception("download non riuscito: " + nome + " " + o);
            File.WriteAllText(f + ".ok", "ok");
        }
        /* NVIDIA: motore CUDA; altre schede: motore Vulkan. Circa 12 GB, solo la prima volta */
        static string Prepara(string m, Action<string> dico)
        {
            bool nv = File.Exists(Sys("nvidia-smi.exe"));
            string sd = Path.Combine(m, nv ? "sdc" : "sdv"), g = "https://github.com/leejet/stable-diffusion.cpp/releases/download/master-1307-0a45f1e/", pronto = Path.Combine(sd, "pronto.ok");
            Directory.CreateDirectory(sd); Directory.CreateDirectory(Path.Combine(m, "lora"));
            if (!File.Exists(pronto))
            {
                string[] zip = nv ? new string[] { "cudart-sd-bin-win-cu12-x64.zip", "sd-master-0a45f1e-bin-win-cuda12-x64.zip" } : new string[] { "sd-master-0a45f1e-bin-win-vulkan-x64.zip" };
                foreach (string z in zip)
                {
                    string f = Path.Combine(m, z); Scarica(g + z, f, 0, "motore grafico", dico); StringBuilder o = new StringBuilder();
                    if (Esegui(Sys("tar.exe"), "-xf \"" + f + "\" -C \"" + sd + "\"", null, o) != 0) throw new Exception("motore non estratto: " + o);
                }
                foreach (string f in Directory.GetFiles(sd, "*", SearchOption.AllDirectories)) if (Path.GetDirectoryName(f) != sd) File.Copy(f, Path.Combine(sd, Path.GetFileName(f)), true);
                File.WriteAllText(pronto, "ok");
            }
            string h = "https://huggingface.co/";
            Scarica(h + "mickmumpitz/Krea2-360-ERP-LoRAs/resolve/main/krea2_oedit_360_erp_outpaint_lora_v1.safetensors", Path.Combine(m, "lora", "krea2_360.safetensors"), 228587600, "modello panorami", dico);
            Scarica(h + "Comfy-Org/Wan_2.1_ComfyUI_repackaged/resolve/main/split_files/vae/wan_2.1_vae.safetensors", Path.Combine(m, "vae.safetensors"), 253815318, "modello immagini 1", dico);
            Scarica(h + "Qwen/Qwen3-VL-4B-Instruct-GGUF/resolve/main/mmproj-Qwen3VL-4B-Instruct-Q8_0.gguf", Path.Combine(m, "mmproj.gguf"), 453974304, "modello vista", dico);
            Scarica(h + "Qwen/Qwen3-VL-4B-Instruct-GGUF/resolve/main/Qwen3VL-4B-Instruct-Q4_K_M.gguf", Path.Combine(m, "qwen3vl.gguf"), 2497281664, "modello testi", dico);
            Scarica(h + "realrebelai/KREA-2_GGUFs/resolve/main/TURBO/Krea-2-Turbo-Q4_K_M.gguf", Path.Combine(m, "krea2.gguf"), 7216993376, "modello immagini 2", dico);
            /* occhi del programma (llama.cpp, stesso modello di vista gia' scaricato): se manca, si va avanti lo stesso */
            string ve = Path.Combine(m, "vedo"), vz = "llama-b12939-bin-win-vulkan-x64.zip";
            if (!File.Exists(Path.Combine(ve, "pronto.ok")))
                try
                {
                    Directory.CreateDirectory(ve); Scarica("https://github.com/ggml-org/llama.cpp/releases/download/b12939/" + vz, Path.Combine(m, vz), 0, "occhi del programma", dico); StringBuilder o = new StringBuilder();
                    if (Esegui(Sys("tar.exe"), "-xf \"" + Path.Combine(m, vz) + "\" -C \"" + ve + "\"", null, o) == 0) { foreach (string f in Directory.GetFiles(ve, "*", SearchOption.AllDirectories)) if (Path.GetDirectoryName(f) != ve) File.Copy(f, Path.Combine(ve, Path.GetFileName(f)), true); File.WriteAllText(Path.Combine(ve, "pronto.ok"), "ok"); }
                }
                catch (OperationCanceledException) { throw; }
                catch (Exception e) { dico("Occhi del programma non disponibili: " + e.Message); }
            return Path.Combine(sd, "sd-cli.exe");
        }

        // ---------------- immagini ----------------
        static byte[] Punti(Bitmap b, out int st)
        {
            BitmapData d = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
            st = d.Stride; byte[] p = new byte[st * b.Height]; Marshal.Copy(d.Scan0, p, 0, p.Length); b.UnlockBits(d); return p;
        }
        static Bitmap Immagine(byte[] p, int w, int h, int st)
        {
            Bitmap b = new Bitmap(w, h, PixelFormat.Format24bppRgb);
            BitmapData d = b.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format24bppRgb);
            for (int y = 0; y < h; y++) Marshal.Copy(p, y * st, new IntPtr(d.Scan0.ToInt64() + (long)y * d.Stride), w * 3);
            b.UnlockBits(d); return b;
        }

        /* cornice di carta bianca e didascalia stampata: lo scenario parte dalla scena, non dalla carta */
        static double[] Margine(Bitmap src) { double[] m = Carta(src); return m[0] > 0 || m[2] < 1 ? m : Cornice(src); }
        static double[] Carta(Bitmap src)
        {
            double[] tutto = { 0, 0, 1, 1 }; double k = Math.Min(1.0, 420.0 / Math.Max(src.Width, src.Height * 1.4));
            int st; byte[] d; int w, h;
            using (Bitmap t = Migliora.Disegna(src, Math.Max(8, (int)(src.Width * k)), Math.Max(8, (int)(src.Height * k)), false, null)) { w = t.Width; h = t.Height; d = Punti(t, out st); }
            Func<int, int, bool> ch = delegate (int x, int y) { int i = y * st + x * 3; return d[i + 2] > 222 && d[i + 1] > 218 && d[i] > 205; };
            Func<int, int, int, double> riga = delegate (int y, int a, int b) { int n = 0; for (int x = a; x < b; x++) if (ch(x, y)) n++; return (double)n / (b - a); };
            Func<int, int, int, double> col = delegate (int x, int a, int b) { int n = 0; for (int y = a; y < b; y++) if (ch(x, y)) n++; return (double)n / (b - a); };
            int l = 0, r = w, u = 0, o = h, y1 = (int)(h * .06), y2 = (int)(h * .75);
            while (l < w * .2 && col(l, y1, y2) > .9) l++;
            while (r > w * .8 && col(r - 1, y1, y2) > .9) r--;
            if (l < 2 || r > w - 2) return tutto;
            while (u < h * .2 && riga(u, l + 2, r - 2) > .88) u++;
            while (o > h * .8 && riga(o - 1, l + 2, r - 2) > .72) o--;
            int yy = o, no = 0, sep = o;
            while (yy > h * .6 && no < 4)
            {
                yy--; int n = 0; for (int x = l + 2; x < r - 2; x++) if (d[yy * st + x * 3 + 2] > 165) n++;
                if ((double)n / (r - l - 4) < .55) no++; else { no = 0; if (riga(yy, l + 2, r - 2) > .9) sep = yy; }
            }
            if (sep < o) o = sep;
            if (u < 2 || o > h - 2 || l >= w * .19 || r <= w * .81 || u >= h * .19) return tutto;
            for (int q = 0; q < w * .02 && col(l, y1, y2) > .12; q++) l++;
            for (int q = 0; q < w * .02 && col(r - 1, y1, y2) > .12; q++) r--;
            for (int q = 0; q < h * .02 && riga(u, l + 2, r - 2) > .12; q++) u++;
            for (int q = 0; q < h * .02 && riga(o - 1, l + 2, r - 2) > .12; q++) o--;
            return new double[] { (l + 1.5) / w, (u + 1.5) / h, (r - 1.5) / w, (o - 1.5) / h };
        }
        /* cornici nere, bianche o doppie attorno alla stampa: si sbucciano una dopo l'altra, da tutti i lati */
        static int Sbuccia(int p, int d, int salta, double lim, int fine, Func<int, double> f)
        {
            for (int j = 0; j <= salta; j++)
            {
                int q = p + j * d, z = q;
                while ((d > 0 ? z : fine - z) < lim && f(d > 0 ? z : z - 1) > .93) z += d;
                if (z != q) return z;
            }
            return p;
        }
        static double[] Cornice(Bitmap src)
        {
            double k = Math.Min(1.0, 420.0 / Math.Max(src.Width, src.Height * 1.4)); int st; byte[] d; int w, h;
            using (Bitmap t = Migliora.Disegna(src, Math.Max(8, (int)(src.Width * k)), Math.Max(8, (int)(src.Height * k)), false, null)) { w = t.Width; h = t.Height; d = Punti(t, out st); }
            int l = 0, r = w, u = 0, o = h; bool fatto = false;
            for (int g = 0; g < 4; g++)
            {
                bool ok = false; int salta = fatto ? 2 : 0;
                for (int tono = 0; tono < 2; tono++)
                {
                    bool nero = tono == 0; int l0 = l, r0 = r, u0 = u, o0 = o, m = Math.Max(1, (o - u) / 12), n = Math.Max(1, (r - l) / 12);
                    Func<int, int, bool> e = delegate (int x, int y) { int i = y * st + x * 3; return nero ? d[i] < 42 && d[i + 1] < 42 && d[i + 2] < 42 : d[i] > 212 && d[i + 1] > 212 && d[i + 2] > 212; };
                    Func<int, double> cx = delegate (int x) { int c = 0; for (int y = u0 + m; y < o0 - m; y++) if (e(x, y)) c++; return (double)c / Math.Max(1, o0 - u0 - 2 * m); };
                    Func<int, double> cy = delegate (int y) { int c = 0; for (int x = l0 + n; x < r0 - n; x++) if (e(x, y)) c++; return (double)c / Math.Max(1, r0 - l0 - 2 * n); };
                    int a = Sbuccia(l, 1, salta, w * .2, w, cx), b = Sbuccia(r, -1, salta, w * .2, w, cx), c1 = Sbuccia(u, 1, salta, h * .2, h, cy), c2 = Sbuccia(o, -1, salta, h * .2, h, cy);
                    int A = a - l, B = r - b, C = c1 - u, E = o - c2; bool lr = Math.Min(A, B) >= 2 && Math.Max(A, B) <= Math.Max(6, 3 * Math.Min(A, B)), ud = Math.Min(C, E) >= 2 && Math.Max(C, E) <= Math.Max(6, 3 * Math.Min(C, E));
                    bool tutti = Math.Min(Math.Min(A, B), Math.Min(C, E)) >= 1 && Math.Max(Math.Max(A, B), Math.Max(C, E)) >= 2;
                    if (!tutti && !(nero && (lr || ud))) continue;
                    if (tutti || lr) { l = a; r = b; } if (tutti || ud) { u = c1; o = c2; } ok = fatto = true;
                }
                if (!ok) break;
            }
            if (!fatto) return new double[] { 0, 0, 1, 1 };
            return new double[] { l > 0 ? (l + 2.0) / w : 0, u > 0 ? (u + 2.0) / h : 0, r < w ? (r - 2.0) / w : 1, o < h ? (o - 2.0) / h : 1 };
        }
        static Bitmap Ritaglia(Bitmap b, double[] m)
        {
            Rectangle q = Rectangle.FromLTRB((int)(m[0] * b.Width), (int)(m[1] * b.Height), Math.Max(1, (int)(m[2] * b.Width)), Math.Max(1, (int)(m[3] * b.Height)));
            return b.Clone(q, PixelFormat.Format24bppRgb);
        }
        static double Lf(double t) { return t > .008856 ? Math.Pow(t, 1 / 3.0) : 7.787 * t + 16 / 116.0; }
        static double Li(byte v) { double x = v / 255.0; return x > .04045 ? Math.Pow((x + .055) / 1.055, 2.4) : x / 12.92; }
        /* stampa in bianco e nero ingiallita, seppia o macchiata: una sola tinta su tutta la foto */
        static bool Tinta(Bitmap src)
        {
            double k = Math.Min(1.0, 300.0 / Math.Max(src.Width, src.Height)); int st, w = Math.Max(8, (int)(src.Width * k)), h = Math.Max(8, (int)(src.Height * k)), n = w * h; byte[] p;
            using (Bitmap t = Migliora.Disegna(src, w, h, false, null)) p = Punti(t, out st);
            double[] a = new double[n], b = new double[n];
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++)
                {
                    int i = y * st + x * 3; double B = Li(p[i]), G = Li(p[i + 1]), R = Li(p[i + 2]);
                    double X = Lf((.412453 * R + .35758 * G + .180423 * B) / .950456), Y = Lf(.212671 * R + .71516 * G + .072169 * B), Z = Lf((.019334 * R + .119193 * G + .950227 * B) / 1.088754);
                    a[y * w + x] = 500 * (X - Y); b[y * w + x] = 200 * (Y - Z);
                }
            double[] a2 = (double[])a.Clone(), b2 = (double[])b.Clone(); Array.Sort(a2); Array.Sort(b2); double s = 0;
            for (int i = 0; i < n; i++) { double u = a[i] - a2[n / 2], v = b[i] - b2[n / 2]; s += Math.Sqrt(u * u + v * v); }
            return s / n < 5.5;
        }
        /* scenario in grigi con la stessa tonalita' della stampa */
        static void Tonalita(byte[] p, int st, Bitmap foto)
        {
            int fs; byte[] f; using (Bitmap t = Migliora.Disegna(foto, 64, 64, false, null)) f = Punti(t, out fs); double[] m = new double[3];
            for (int y = 0; y < 64; y++) for (int x = 0; x < 64; x++) for (int c = 0; c < 3; c++) m[c] += f[y * fs + x * 3 + c];
            double l = Math.Max(1, m[0] * .114 + m[1] * .587 + m[2] * .299);
            for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { int i = y * st + x * 3; double g = p[i] * .114 + p[i + 1] * .587 + p[i + 2] * .299; for (int c = 0; c < 3; c++) p[i + c] = (byte)Math.Min(255, g * m[c] / l + .5); }
        }
        /* controllo: colori inventati attorno a una foto senza colori, o macchie rosa e arancio nel cielo. 0 = pulito, oltre 1 = da rifare */
        static double Sporco(byte[] p, int st, double tw, double th, bool senza)
        {
            int n = 0, k = 0;
            for (int y = 0; y < H; y++)
            {
                double lat = (.5 - (y + .5) / H) * Math.PI; if (!senza && lat < .12) break;
                for (int x = 0; x < W; x++)
                {
                    double lon = ((x + .5) / W - .5) * 2 * Math.PI, z = Math.Cos(lat) * Math.Cos(lon);
                    if (z > 1e-3 && Math.Abs(Math.Cos(lat) * Math.Sin(lon) / z) < tw && Math.Abs(Math.Sin(lat) / z) < th) continue;
                    int i = y * st + x * 3, mx = Math.Max(p[i], Math.Max(p[i + 1], p[i + 2])), mi = Math.Min(p[i], Math.Min(p[i + 1], p[i + 2])); n++;
                    if (senza ? mx - mi > 60 : mx - mi > 75 && p[i + 2] == mx) k++;
                }
            }
            return n == 0 ? 0 : 100.0 * k / n / (senza ? .3 : 6);
        }
        /* stacco sul bordo tra foto e scenario: differenza media di colore. Oltre 1 = si vede il riquadro, da rifare */
        /* il filo sottile che puo' restare nel cielo, lungo il bordo della foto: si sfuma dall'interno all'esterno */
        static void Cura(byte[] p, int st, int w, int h, double tw, double th)
        {
            const double A = .93, B = 1.09; int r = Math.Max(2, 4 * w / W); byte[] o = (byte[])p.Clone(); float[] ok = new float[w * h]; float[] R3 = new float[w * h * 3]; int y1 = h / 2;
            Func<double, double, double[]> media = delegate (double X, double Y)
            {
                double la = Math.Atan2(Y, Math.Sqrt(1 + X * X)); int cx = (int)((Math.Atan(X) / 2 / Math.PI + .5) * w), cy = (int)((.5 - la / Math.PI) * h), n = 0; double[] q = new double[3];
                for (int v = -r; v <= r; v += r / 2) for (int u = -r; u <= r; u += r / 2) { int i = Math.Max(0, Math.Min(h - 1, cy + v)) * st + (cx + u + w) % w * 3; q[0] += o[i]; q[1] += o[i + 1]; q[2] += o[i + 2]; n++; }
                for (int c = 0; c < 3; c++) q[c] /= n; return q;
            };
            for (int y = 0; y < y1; y++) for (int x = w / 4; x < w * 3 / 4; x++)
                {
                    double lat = (.5 - (y + .5) / h) * Math.PI, lon = ((x + .5) / w - .5) * 2 * Math.PI, z = Math.Cos(lat) * Math.Cos(lon); if (z < 1e-3) continue;
                    double X = Math.Cos(lat) * Math.Sin(lon) / z, Y = Math.Sin(lat) / z, m = Math.Max(Math.Abs(X) / tw, Math.Abs(Y) / th); if (m <= A || m >= B) continue;
                    double[] a = media(X * A / m, Y * A / m), b = media(X * B / m, Y * B / m); if (a[0] < a[2] - 12 || b[0] < b[2] - 12 || a[1] < 90 || b[1] < 90) continue;
                    double t = Dolce(A, B, m); bool bene = true; int i = y * st + x * 3, k = y * w + x;
                    for (int c = 0; c < 3; c++) { double v = a[c] + (b[c] - a[c]) * t; R3[k * 3 + c] = (float)v; if (Math.Abs(a[c] - b[c]) > 60 || Math.Abs(o[i + c] - v) > 45) bene = false; }
                    if (bene) ok[k] = (float)Math.Max(0, Math.Min(1, Math.Min((m - A) / .02, (B - m) / .03)));
                }
            int e = Math.Max(1, r / 2);
            for (int y = 0; y < y1; y++) for (int x = w / 4; x < w * 3 / 4; x++)
                {
                    int k = y * w + x; if (R3[k * 3 + 1] <= 0) continue; float q = 0; int n = 0;
                    for (int v = -e; v <= e; v++) for (int u = -e; u <= e; u++) { int yy = y + v; if (yy < 0 || yy >= y1) continue; q += ok[yy * w + x + u] > 0 ? 1 : 0; n++; }
                    q = q / n * ok[k]; if (ok[k] <= 0) continue; for (int c = 0; c < 3; c++) { int i = y * st + x * 3 + c; p[i] = (byte)(o[i] * (1 - q) + R3[k * 3 + c] * q + .5f); }
                }
        }
        /* scenari fatti con la versione di poco fa: basta togliere il filo, senza rifarli */
        const string UNICI = "church|tower|bell|campanile|castle|bridge|statue|monument|fountain|cathedral|dome";
        static bool Ritocca(Voce v, string m)
        {
            string s7 = Path.Combine(Dir(), v.Chiave + ".ok7"), j = FilePronto(v); if (!File.Exists(s7) || j == null) return false;
            using (Bitmap b = Migliora.Leggi(j)) if (Cartellone(b, m, Path.Combine(Foto.Dati(), "scena_lavoro"))) return false;
            File.WriteAllText(Segno(v), "ok"); return true;
        }
        static double Stacco(byte[] p, int st, Bitmap foto, double tw, double th)
        {
            int fs, w = 128, h = Math.Max(8, 128 * foto.Height / foto.Width), n = 0; byte[] f; using (Bitmap t = Migliora.Disegna(foto, w, h, false, null)) f = Punti(t, out fs); double s = 0;
            for (int i = 0; i < 160; i++)
            {
                double t = -.9 + 1.8 * (i % 40) / 39, a = i < 40 ? t : i < 80 ? 1 : i < 120 ? t : -1, b = i < 40 ? -1 : i < 80 ? t : i < 120 ? 1 : t, X = a * tw * 1.06, Y = b * th * 1.06, lon = Math.Atan(X), lat = Math.Atan2(Y, Math.Sqrt(1 + X * X));
                int x = (int)((lon / 2 / Math.PI + .5) * W), y = (int)((.5 - lat / Math.PI) * H), u = (int)((.5 + a * .46) * w), v = (int)((.5 - b * .46) * h); double q = 0;
                for (int c = 0; c < 3; c++) { double g = 0, k = 0; for (int j = -3; j <= 3; j++) for (int z = -3; z <= 3; z++) { g += p[Math.Max(0, Math.Min(H - 1, y + j)) * st + (x + z + W) % W * 3 + c]; k += f[Math.Max(0, Math.Min(h - 1, v + j)) * fs + Math.Max(0, Math.Min(w - 1, u + z)) * 3 + c]; } q += Math.Abs(g - k) / 49; }
                s += q / 3; n++;
            }
            return s / n / 48;
        }
        static string Segno(Voce v) { return Path.Combine(Dir(), v.Chiave + ".ok8"); }
        /* gli scenari delle versioni precedenti si rifanno: ora il mondo intorno e' della stessa epoca della foto */
        public static bool Finite() { return !InCorso && !stop; }
        public static void Annulla() { stop = false; }
        public static bool Pronta(Voce v) { return FilePronto(v) != null && (File.Exists(Segno(v)) || File.Exists(Path.Combine(Dir(), v.Chiave + ".ok5")) || File.Exists(Path.Combine(Dir(), v.Chiave + ".ok6")) || File.Exists(Path.Combine(Dir(), v.Chiave + ".ok7"))); }
        static bool DaRifare(Voce v) { return FilePronto(v) != null && !File.Exists(Segno(v)); }
        /* le webp Windows non le apre: si guardano dopo averle migliorate */
        public static bool DaVedere(Voce v) { return v.Percorso.EndsWith(".webp", StringComparison.OrdinalIgnoreCase) && !File.Exists(Foto.FileMigliore(v)); }
        /* guardate a occhio una per una: stampe virate, bianco e nero e cartoline con piu' foto insieme */
        const string TOLTE = "5BFF36A773A66F8CECDA7A0C BB4E526E5C8AC118E005A8EE F3A3E2A480348F0F5336D5FD 8C0A34FA02775AC129B7CE7C E8D8810E96ECA60C7D9AA94C 8C741F8050112052B8DDAD3F CC450C7469249F80509F3117 D77C4D21E442B1A4F2068DB8 2877C04DAB4C41A6084F8C64 7ED32702C03DD03D3E682E8F D6A556DDEB2CB27D8BA81FB1 D48BB9DFBD127F584AD91CD7 F49F12D10E4CE882599A8F72 CC82B91BD9AE6FC1203E4EA1 7C31AE06A434C9903FB0100D BAA619E0A8620A7B6CE98268 477853FFB6485C582BB0EA9B F0684DDBE502282F28FF9BCB 2F0ADEAB7DE5A36A87459499 719F9DBD895E6DF5527B43F3 D534444A057E0FAD7991C11E EE5D3F4CBFA5FA750DDEE499 2006F5041D378938008E7DC4 263AEBDA0A5BD04A74D86E0F 82D8E8C278FB28DF37688907 5F5DFCDE5F3407255BC570F6 C2E55BD7426AF6DE10451BFD FB03E2C1392F5056E0A82D95 A97EC8073E3DB474C5CA5C61 16172BB93AF11E93DD6B1741 218F22D34F26DE2BDA3DC5D8";
        public static bool AColori(Voce v) { if (TOLTE.Contains(v.Chiave)) return false; if (Colorata(v) || DaVedere(v)) return true; Bitmap b; try { b = Migliora.Leggi(v.Percorso); } catch { b = Migliora.Leggi(Foto.FileMigliore(v)); } using (b) return !Migliora.BiancoNero(b) && !Tinta(b) && !Virata(b); }
        /* stampa ingiallita, seppia o blu: un colore solo, che cambia soltanto con la luce */
        static bool Virata(Bitmap src)
        {
            double k = Math.Min(1.0, 300.0 / Math.Max(src.Width, src.Height)); int st, w = Math.Max(16, (int)(src.Width * k)), h = Math.Max(16, (int)(src.Height * k)), n = w * h; byte[] p;
            using (Bitmap t = Migliora.Disegna(src, w, h, false, null)) p = Punti(t, out st);
            double[][] q = { new double[n], new double[n], new double[n] };
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++)
                {
                    int i = y * st + x * 3; double B = Li(p[i]), G = Li(p[i + 1]), R = Li(p[i + 2]);
                    double X = Lf((.412453 * R + .35758 * G + .180423 * B) / .950456), Y = Lf(.212671 * R + .71516 * G + .072169 * B), Z = Lf((.019334 * R + .119193 * G + .950227 * B) / 1.088754);
                    q[0][y * w + x] = 116 * Y - 16; q[1][y * w + x] = 500 * (X - Y); q[2][y * w + x] = 200 * (Y - Z);
                }
            for (int c = 0; c < 3; c++)
            {
                double[] o = new double[n];
                for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { double z = 0; for (int v = -4; v <= 4; v++) for (int u = -4; u <= 4; u++) z += q[c][Math.Max(0, Math.Min(h - 1, y + v)) * w + Math.Max(0, Math.Min(w - 1, x + u))]; o[y * w + x] = z / 81; }
                q[c] = o;
            }
            double sc = 0, va = 0, vb = 0, res = 0;
            for (int i = 0; i < n; i++) { sc += Math.Sqrt(q[1][i] * q[1][i] + q[2][i] * q[2][i]); va += q[1][i]; vb += q[2][i]; }
            for (int f = 0; f < 10; f++)
            {
                List<double> A = new List<double>(), B = new List<double>(); for (int i = 0; i < n; i++) if (Math.Max(0, Math.Min(9, (int)(q[0][i] / 10))) == f) { A.Add(q[1][i]); B.Add(q[2][i]); }
                if (A.Count <= 20) continue; double[] a = A.ToArray(), b = B.ToArray(); Array.Sort(a); Array.Sort(b); double ma = a[a.Length / 2], mb = b[b.Length / 2];
                for (int i = 0; i < A.Count; i++) res += Math.Sqrt((A[i] - ma) * (A[i] - ma) + (B[i] - mb) * (B[i] - mb));
            }
            double r = res / n, conc = Math.Sqrt(va * va + vb * vb) / Math.Max(1e-6, sc), cm = sc / n; return (r < 1.8 && conc >= .88) || r < 3.25 && conc >= .6 || conc >= .985 || (conc >= .965 && r / cm < .285);
        }
        /* di che anni e': dal nome del file (1961, anni 60, inizi 900...), altrimenti gli anni '50 per le foto d'epoca colorate */
        static int Anno(Voce v)
        {
            string n = Path.GetFileNameWithoutExtension(v.Nome).ToLowerInvariant(); if (Regex.IsMatch(n, "chatgpt|gemini|attuale|oggi")) return 0; Match m;
            m = Regex.Match(n, @"(?<!\d)(1[89]\d\d|20[0-2]\d)(?!\d)"); if (m.Success) return int.Parse(m.Value);
            m = Regex.Match(n, @"anni ?(\d\d)(?!\d)"); if (m.Success) return 1900 + int.Parse(m.Groups[1].Value);
            if (Regex.IsMatch(n, @"(inizi|primi) ?9\d*0")) return 1908; if (Regex.IsMatch(n, @"(^|\s)800(\s|$)")) return 1895; if (Regex.IsMatch(n, "tempi di guerra|bombard|carri armati|austriaco")) return 1944;
            m = Regex.Match(n, @"(mozzo|psp|gennaio|nuova) (\d\d)(?!\d)"); if (m.Success && int.Parse(m.Groups[2].Value) > 20) return 1900 + int.Parse(m.Groups[2].Value);
            return Colorata(v) ? 1955 : 0;
        }
        /* si descrive solo quello che ci dev'essere: a nominare le cose moderne, l'IA le disegna */
        static string Epoca(Voce v) { return Epoca(Anno(v)); }
        static string Epoca(int a)
        {
            if (a == 0) return " Everything around belongs to the same years as the photo.";
            string c = a < 1920 ? "dirt roads and cobblestones, horse-drawn carts, plain old houses with wooden shutters, people in early 1900s clothes" : a < 1946 ? "dirt roads and cobblestones, bicycles and horse carts, plain old houses with wooden shutters, people in 1930s clothes" : a < 1970 ? "quiet, almost empty streets of packed earth or plain old asphalt, bicycles, at most one small round vintage 1950s Fiat 600 car far away, old houses with wooden shutters, hand-painted shop signs, simple street lamps" : a < 1990 ? "quiet streets, a few boxy vintage 1970s cars like a Fiat 127, period shops and street lamps" : "quiet streets of the 1990s";
            return " The year is " + a + ", like a vintage photograph of the time brought back to life: " + c + ".";
        }
        /* apertura della macchina fotografica        /* apertura della macchina fotografica: 84 gradi in larghezza, al massimo 72 in altezza */
        static void Apertura(double w, double h, out double tw, out double th)
        {
            tw = Math.Tan(42 * Math.PI / 180); th = tw * h / w; double lim = Math.Tan(36 * Math.PI / 180);
            if (th > lim) { th = lim; tw = th * w / h; }
        }
        /* la foto al suo posto sulla sfera, tutto il resto verde: e' quello che l'IA deve disegnare */
        static Bitmap Tela(Bitmap foto, double tw, double th)
        {
            int fw = Math.Max(16, (int)Math.Min(foto.Width, W / (2 * Math.PI) * 2 * Math.Atan(tw) * 1.3)), fh = Math.Max(16, fw * foto.Height / foto.Width), st, s2 = W * 3;
            byte[] o = new byte[s2 * H], p; using (Bitmap r = Migliora.Disegna(foto, fw, fh, false, null)) p = Punti(r, out st);
            for (int y = 0; y < H; y++)
            {
                double lat = (.5 - (y + .5) / H) * Math.PI, cl = Math.Cos(lat), sl = Math.Sin(lat);
                for (int x = 0; x < W; x++)
                {
                    double lon = ((x + .5) / W - .5) * 2 * Math.PI, z = cl * Math.Cos(lon); int i = y * s2 + x * 3; o[i + 1] = 255; if (z < 1e-3) continue;
                    double a = cl * Math.Sin(lon) / z / tw, b = sl / z / th; if (Math.Abs(a) > 1 || Math.Abs(b) > 1) continue;
                    double u = Math.Max(0, Math.Min(fw - 1.001, (a * .5 + .5) * fw - .5)), v = Math.Max(0, Math.Min(fh - 1.001, (.5 - b * .5) * fh - .5));
                    int iu = (int)u, iv = (int)v, j = iv * st + iu * 3; double g = u - iu, f = v - iv;
                    for (int c = 0; c < 3; c++) o[i + c] = (byte)((p[j + c] * (1 - g) + p[j + 3 + c] * g) * (1 - f) + (p[j + st + c] * (1 - g) + p[j + st + 3 + c] * g) * f + .5);
                }
            }
            return Immagine(o, W, H, s2);
        }
        /* macchie verdi rimaste: si riempiono, dal bordo verso l'interno, con quello che c'e' intorno */
        static void Verde(byte[] p, int st)
        {
            bool[] m = new bool[W * H];
            for (int y = 0; y < H; y++) for (int x = 0; x < W; x++)
                {
                    int i = y * st + x * 3; if (p[i + 1] <= 90 || p[i + 1] - Math.Max(p[i], p[i + 2]) <= 55) continue;
                    for (int b = -5; b <= 5; b++) for (int a = -5; a <= 5; a++) if (y + b >= 0 && y + b < H) m[(y + b) * W + (x + a + W) % W] = true;
                }
            Riempi(p, st, m);
        }
        /* alone della tela lungo il bordo della foto: punti piu' verdi di quello che hanno intorno */
        static void Filo(byte[] p, int st, double tw, double th)
        {
            double[] v = new double[W * H], s = new double[(W + 1) * (H + 1)]; bool[] m = new bool[W * H];
            for (int y = 0; y < H; y++) { double r = 0; for (int x = 0; x < W; x++) { int i = y * st + x * 3; v[y * W + x] = p[i + 1] - (p[i] + p[i + 2]) / 2.0; r += v[y * W + x]; s[(y + 1) * (W + 1) + x + 1] = s[y * (W + 1) + x + 1] + r; } }
            for (int y = 0; y < H; y++)
            {
                double lat = (.5 - (y + .5) / H) * Math.PI;
                for (int x = 0; x < W; x++)
                {
                    double lon = ((x + .5) / W - .5) * 2 * Math.PI, z = Math.Cos(lat) * Math.Cos(lon); if (z < 1e-3) continue;
                    double q = Math.Max(Math.Abs(Math.Cos(lat) * Math.Sin(lon) / z / tw), Math.Abs(Math.Sin(lat) / z / th)); if (Math.Abs(q - 1) > .05) continue;
                    int x0 = Math.Max(0, x - 12), x1 = Math.Min(W, x + 13), y0 = Math.Max(0, y - 12), y1 = Math.Min(H, y + 13); double media = (s[y1 * (W + 1) + x1] - s[y0 * (W + 1) + x1] - s[y1 * (W + 1) + x0] + s[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
                    if (v[y * W + x] - media > 9) for (int b = -2; b <= 2; b++) for (int a = -2; a <= 2; a++) if (y + b >= 0 && y + b < H) m[(y + b) * W + (x + a + W) % W] = true;
                }
            }
            Riempi(p, st, m);
        }
        static void Riempi(byte[] p, int st, bool[] m)
        {
            List<int> resto = new List<int>(); for (int i = 0; i < m.Length; i++) if (m[i]) resto.Add(i);
            while (resto.Count > 0)
            {
                List<int> dopo = new List<int>(), fatti = new List<int>(); List<byte[]> val = new List<byte[]>();
                foreach (int q in resto)
                {
                    int x = q % W, y = q / W, k = 0; int[] s = new int[3];
                    for (int b = -2; b <= 2; b++) for (int a = -2; a <= 2; a++)
                        {
                            int yy = y + b, xx = (x + a + W) % W; if (yy < 0 || yy >= H || m[yy * W + xx]) continue;
                            k++; for (int c = 0; c < 3; c++) s[c] += p[yy * st + xx * 3 + c];
                        }
                    if (k < 4) dopo.Add(q); else { fatti.Add(q); val.Add(new byte[] { (byte)(s[0] / k), (byte)(s[1] / k), (byte)(s[2] / k) }); }
                }
                if (fatti.Count == 0) break;
                for (int i = 0; i < fatti.Count; i++) { m[fatti[i]] = false; for (int c = 0; c < 3; c++) p[fatti[i] / W * st + fatti[i] % W * 3 + c] = val[i][c]; }
                resto = dopo;
            }
        }
        /* niente stacco di luce tra foto e scenario: la differenza sul bordo si scioglie verso l'esterno */
        static double Dolce(double a, double b, double x) { double t = Math.Max(0, Math.Min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
        /* cielo dello scenario: tutto quello che, partendo da sopra la testa, e' collegato e ha colore di cielo */
        static float[] Cielo(byte[] p, int st)
        {
            byte[] q = new byte[W * H]; int alto = (int)(H * .52); int[] pila = new int[W * H]; int n = 0;
            Func<int, int, bool> e = delegate (int x, int y)
            {
                int B = 0, G = 0, Rr = 0, k = 0; for (int v = -2; v <= 2; v += 2) for (int u = -2; u <= 2; u += 2) { int j = Math.Max(0, Math.Min(H - 1, y + v)) * st + (x + u + W) % W * 3; B += p[j]; G += p[j + 1]; Rr += p[j + 2]; k++; }
                int i = y * st + x * 3; return B >= Rr - 12 * k && G > 35 * k && Math.Abs(p[i] - B / k) < 14 && Math.Abs(p[i + 1] - G / k) < 14 && Math.Abs(p[i + 2] - Rr / k) < 14;
            };
            for (int x = 0; x < W; x += 8) if (e(x, 2)) { q[2 * W + x] = 1; pila[n++] = 2 * W + x; }
            while (n > 0)
            {
                int i = pila[--n], x = i % W, y = i / W;
                for (int k = 0; k < 4; k++) { int xx = (x + (k == 0 ? 1 : k == 1 ? W - 1 : 0)) % W, yy = y + (k == 2 ? 1 : k == 3 ? -1 : 0); if (yy < 0 || yy >= alto) continue; int j = yy * W + xx; if (q[j] == 0) { if (e(xx, yy)) { q[j] = 1; pila[n++] = j; } else q[j] = 2; } }
            }
            float[] a = new float[W * H], b = new float[W * H]; const int r = 7;
            for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { int c = 0; for (int u = -r; u <= r; u++) if (q[y * W + (x + u + W) % W] == 1) c++; a[y * W + x] = c / (2f * r + 1); }
            for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { float c = 0; for (int u = -r; u <= r; u++) c += a[Math.Max(0, Math.Min(H - 1, y + u)) * W + x]; b[y * W + x] = c / (2f * r + 1); }
            return b;
        }
        /* niente riquadro: subito dentro e subito fuori dal bordo lo scenario prende la luce della foto; nel cielo la differenza si scioglie su tutta la volta */
        static void Accorda(byte[] p, int st, Bitmap foto, double tw, double th)
        {
            const int n = 60, N = 4 * n, gw = 256, gh = 128; int fw = 256, fh = Math.Max(8, 256 * foto.Height / foto.Width), fs;
            byte[] f; using (Bitmap r = Migliora.Disegna(foto, fw, fh, false, null)) f = Punti(r, out fs);
            double[,] dir = new double[N, 3]; bool[] ci = new bool[N], su = new bool[N]; int nc = 0; double[][,] D = { new double[N, 3], new double[N, 3] };
            for (int k = 0; k < 2; k++) for (int i = 0; i < N; i++)
                {
                    double o = k == 0 ? 1.05 : .9, w2 = k == 0 ? .97 : .9, t = -1 + 2.0 * (i % n) / n, a = i < n ? t : i < 2 * n ? 1 : i < 3 * n ? -t : -1, b = i < n ? -1 : i < 2 * n ? t : i < 3 * n ? 1 : -t;
                    double X = a * tw * o, Y = b * th * o, lon = Math.Atan(X), lat = Math.Atan2(Y, Math.Sqrt(1 + X * X)); double[] S = new double[3], Q = new double[3];
                    int sx = (int)((lon / 2 / Math.PI + .5) * W), sy = (int)((.5 - lat / Math.PI) * H), px = (int)((.5 + a * w2 / 2) * fw), py = (int)((.5 - b * w2 / 2) * fh);
                    for (int c = 0; c < 3; c++)
                    {
                        for (int v = -4; v <= 4; v++) for (int u = -6; u <= 6; u++) S[c] += p[Math.Max(0, Math.Min(H - 1, sy + v)) * st + (sx + u + W) % W * 3 + c] / 117.0;
                        for (int v = -4; v <= 4; v++) for (int u = -4; u <= 4; u++) Q[c] += f[Math.Max(0, Math.Min(fh - 1, py + v)) * fs + Math.Max(0, Math.Min(fw - 1, px + u)) * 3 + c] / 81.0;
                        D[k][i, c] = Q[c] - S[c];
                    }
                    if (k > 0) continue;
                    su[i] = b > .1; ci[i] = su[i] && Q[0] * .114 + Q[1] * .587 + Q[2] * .299 > 115 && Q[0] >= Q[2] - 12 && S[0] >= S[2] - 12 && S[1] > 35; if (ci[i]) nc++;
                    double bx = a * tw, by = b * th, L = Math.Sqrt(1 + bx * bx + by * by); dir[i, 0] = bx / L; dir[i, 1] = by / L; dir[i, 2] = 1 / L;
                }
            bool usa = nc >= 20; float[][] C = new float[2][], V = new float[2][]; float[] sm = usa ? Cielo(p, st) : null;
            for (int k = 0; k < 2; k++)
            {
                double[,] d = D[k], e = new double[N, 3], z2 = new double[N, 3];
                for (int c = 0; c < 3; c++)
                {
                    double[] g = new double[N];
                    for (int i = 0; i < N; i++) { double[] z = new double[13]; for (int j = -6; j <= 6; j++) z[j + 6] = d[(i + j + N) % N, c]; Array.Sort(z); g[i] = z[6]; }
                    for (int i = 0; i < N; i++) { double s = 0; for (int j = -4; j <= 4; j++) s += g[(i + j + N) % N]; e[i, c] = Math.Max(-55, Math.Min(55, s / 9)); z2[i, c] = Math.Max(-130, Math.Min(130, d[i, c])); }
                }
                for (int i = 0; i < N; i++)
                {
                    double lu = e[i, 0] * .114 + e[i, 1] * .587 + e[i, 2] * .299, l2 = z2[i, 0] * .114 + z2[i, 1] * .587 + z2[i, 2] * .299, q = su[i] && !ci[i] ? .35 : 1;
                    for (int c = 0; c < 3; c++) { e[i, c] = (lu + Math.Max(-14, Math.Min(14, e[i, c] - lu))) * q; z2[i, c] = l2 + Math.Max(-60, Math.Min(60, z2[i, c] - l2)); }
                }
                C[k] = new float[(gw + 1) * gh * 3]; V[k] = new float[(gw + 1) * gh * 3];
                for (int y = 0; y < gh; y++) for (int x = 0; x <= gw; x++)
                    {
                        double lat = (.5 - (y + .5) / gh) * Math.PI, lon = ((double)x / gw - .5) * 2 * Math.PI, vx = Math.Sin(lon) * Math.Cos(lat), vy = Math.Sin(lat), vz = Math.Cos(lon) * Math.Cos(lat), sw = 0, a0 = 9, s2 = 0, a2 = 9; double[] s = new double[3], r = new double[3];
                        for (int i = 0; i < N; i++)
                        {
                            double an = Math.Acos(Math.Max(-1, Math.Min(1, vx * dir[i, 0] + vy * dir[i, 1] + vz * dir[i, 2]))), q = 1 / (an * an + .0006);
                            if (an < a0) a0 = an; sw += q; for (int c = 0; c < 3; c++) s[c] += q * e[i, c];
                            if (ci[i]) { q = 1 / (an * an + .004); if (an < a2) a2 = an; s2 += q; for (int c = 0; c < 3; c++) r[c] += q * z2[i, c]; }
                        }
                        for (int c = 0; c < 3; c++) { int j = (y * (gw + 1) + x) * 3 + c; C[k][j] = (float)(s[c] / sw * Math.Exp(-(a0 / .4) * (a0 / .4))); if (usa) V[k][j] = (float)(r[c] / s2 * Math.Exp(-(a2 / 1.3) * (a2 / 1.3))); }
                    }
            }
            for (int y = 0; y < H; y++)
            {
                double lat = (.5 - (y + .5) / H) * Math.PI, gy = Math.Max(0, Math.Min(gh - 1.001, (y + .5) / H * gh - .5)); int iy = (int)gy; double fy = gy - iy;
                for (int x = 0; x < W; x++)
                {
                    double lon = ((x + .5) / W - .5) * 2 * Math.PI, z = Math.Cos(lat) * Math.Cos(lon), m = z > 1e-3 ? Math.Max(Math.Abs(Math.Cos(lat) * Math.Sin(lon) / z) / tw, Math.Abs(Math.Sin(lat) / z) / th) : 9;
                    if (m < .55) continue;
                    double fuori = Dolce(.97, 1.03, m), k = usa ? sm[y * W + x] : 0, gx = (x + .5) / W * gw; int ix = Math.Min(gw - 1, (int)gx); double fx = gx - ix; int j = (iy * (gw + 1) + ix) * 3, j2 = j + (gw + 1) * 3, i = y * st + x * 3;
                    for (int c = 0; c < 3; c++)
                    {
                        double tot = 0;
                        for (int q = 0; q < 2; q++)
                        {
                            double pe = q == 0 ? fuori : 1 - fuori; if (pe <= 0) continue; float[] A = C[q], B = V[q];
                            tot += pe * (1 - k) * ((A[j + c] * (1 - fx) + A[j + 3 + c] * fx) * (1 - fy) + (A[j2 + c] * (1 - fx) + A[j2 + 3 + c] * fx) * fy);
                            if (k > 0) tot += pe * k * ((B[j + c] * (1 - fx) + B[j + 3 + c] * fx) * (1 - fy) + (B[j2 + c] * (1 - fx) + B[j2 + 3 + c] * fx) * fy);
                        }
                        p[i + c] = (byte)Math.Max(0, Math.Min(255, p[i + c] + tot + .5));
                    }
                }
            }
        }

        // ---------------- una foto ----------------
        static string Descrivi(Voce v, bool grigia)
        {
            string t = Path.GetFileNameWithoutExtension(v.Nome).ToLowerInvariant();
            t = Regex.Replace(t, @"chatgpt.*|\d{5,}(_\w+)*", " "); t = Regex.Replace(t, @"[^a-z\u00e0-\u00fa0-9]+", " ");
            t = Regex.Replace(t, @"\b(colou?r[ie]?|psp|sp)\b", " "); t = Regex.Replace(t, @"\s+", " ").Trim();
            return (grigia ? "Black and white vintage photograph" : "Color photograph") + (t.Contains("chernobyl") ? "" : (Regex.IsMatch(t, "pellegrino|zogno|bracca|trescore|roncola") ? " of a mountain valley near Bergamo, northern Italy" : " of a small town on the plain near Bergamo, northern Italy, with low green hills far on the horizon")) + (t.Length > 3 ? ", " + t : "")
                + ". The viewer is standing there at that very moment. Continue the same place naturally in every direction, also behind the viewer, with the same light, buildings, vegetation and ground as in the photo. The photo is part of the scene, not a poster, billboard or frame. If the photo is taken from a hill, a tower or an aircraft, the viewer is at that same height and sees the landscape far below and all around. Real open sky above, real ground below, empty foreground around the viewer." + Epoca(v);
        }
        /* il programma guarda la foto: da dove e' presa, che terreno e che cielo ci sono, che cosa c'e' intorno. Se non riesce, si usa solo il nome */
        const string DOMANDE = "Look at this old photograph. The photographer stands inside the place. Answer with exactly six lines, in English, nothing else. VIEW: one word among street, square, courtyard, field, river, bridge, hillside, aerial, indoor. GROUND: one word among snow, grass, earth, gravel, cobblestone, asphalt, water, floor. SKY: the sky colour and weather in at most six words, or none. LIGHT: the light and season in at most six words. AROUND: in at most thirty words, what the photographer would see on the left, on the right and behind, consistent with the photo. YEAR: your best guess of the year of the photo, four digits only.";
        static Dictionary<string, string> Guarda(Voce v, Bitmap foto, string m, string la)
        {
            Dictionary<string, string> r = new Dictionary<string, string>(); string f = Path.Combine(Dir(), v.Chiave + ".vista"), t = "";
            try
            {
                if (File.Exists(f)) t = File.ReadAllText(f);
                else
                {
                    string exe = Path.Combine(m, "vedo", "llama-mtmd-cli.exe"); if (!File.Exists(exe)) return r;
                    string img = Path.Combine(la, "vista.jpg"); double k = Math.Min(1, 896.0 / Math.Max(foto.Width, foto.Height)); using (Bitmap p = Migliora.Disegna(foto, (int)(foto.Width * k), (int)(foto.Height * k), false, null)) p.Save(img, ImageFormat.Jpeg);
                    StringBuilder o = new StringBuilder(); Esegui(exe, "-m \"" + Path.Combine(m, "qwen3vl.gguf") + "\" --mmproj \"" + Path.Combine(m, "mmproj.gguf") + "\" --image \"" + img + "\" -ngl 99 -c 4096 -n 200 --temp 0.1 -p \"" + DOMANDE + "\"", Path.GetDirectoryName(exe), o); if (stop) throw new OperationCanceledException();
                    t = o.ToString(); File.WriteAllText(Path.Combine(Foto.Dati(), "ultima_vista.txt"), t);
                }
                foreach (string c in new string[] { "VIEW", "GROUND", "SKY", "LIGHT", "AROUND", "YEAR" }) { MatchCollection mm = Regex.Matches(t, @"(?m)^\W*" + c + @"\W*:\W*([^\r\n]+)"); if (mm.Count > 0) { string x = Regex.Replace(mm[mm.Count - 1].Groups[1].Value, @"[^A-Za-z0-9 ,.;'-]+", " ").Trim(); if (x.Length > 260) x = x.Substring(0, 260); r[c] = x; } }
                if (r.Count >= 4 && !File.Exists(f)) { StringBuilder z = new StringBuilder(); foreach (KeyValuePair<string, string> kv in r) z.Append(kv.Key + ": " + kv.Value + "\r\n"); File.WriteAllText(f, z.ToString()); }
                if (r.Count < 4) r.Clear();
            }
            catch (OperationCanceledException) { throw; }
            catch { r.Clear(); }
            return r;
        }
        /* riguarda lo scenario finito: se la foto e' diventata un cartellone o un quadro, non va bene */
        static bool Cartellone(Bitmap pano, string m, string la)
        {
            string exe = Path.Combine(m, "vedo", "llama-mtmd-cli.exe"), img = Path.Combine(la, "riguarda.jpg"); if (!File.Exists(exe)) return false; Directory.CreateDirectory(la);
            using (Bitmap c = pano.Clone(new Rectangle((int)(pano.Width * .28), (int)(pano.Height * .24), (int)(pano.Width * .44), (int)(pano.Height * .52)), PixelFormat.Format24bppRgb)) using (Bitmap p = Migliora.Disegna(c, 896, 896 * c.Height / c.Width, false, null)) p.Save(img, ImageFormat.Jpeg);
            StringBuilder o = new StringBuilder(); Esegui(exe, "-m \"" + Path.Combine(m, "qwen3vl.gguf") + "\" --mmproj \"" + Path.Combine(m, "mmproj.gguf") + "\" --image \"" + img + "\" -ngl 99 -c 4096 -n 12 --temp 0 -p \"Is there a large billboard, poster, printed panel or framed picture standing in the middle of this scene, showing a photograph with visible straight edges? Answer with one line only. PANEL: yes or PANEL: no\"", Path.GetDirectoryName(exe), o); if (stop) throw new OperationCanceledException();
            return Regex.IsMatch(o.ToString(), @"(?im)^\W*(PANEL\W*)?yes\b");
        }
        static string Descrivi(Voce v, bool grigia, Dictionary<string, string> g)
        {
            if (!g.ContainsKey("VIEW") || !g.ContainsKey("GROUND")) return Descrivi(v, grigia);
            string vi = g["VIEW"].ToLowerInvariant(), te = g["GROUND"].ToLowerInvariant(), ci = g.ContainsKey("SKY") ? g["SKY"].ToLowerInvariant() : "", lu = g.ContainsKey("LIGHT") ? g["LIGHT"].ToLowerInvariant() : "", ar = g.ContainsKey("AROUND") ? g["AROUND"] : "";
            bool alto = Regex.IsMatch(vi, "aerial|hillside"), dentro = vi.Contains("indoor"), neve = te.Contains("snow") || lu.Contains("snow") || Regex.IsMatch(v.Nome, "neve|nevica", RegexOptions.IgnoreCase); int a = Anno(v); Match ym; if (a == 0 && g.ContainsKey("YEAR") && (ym = Regex.Match(g["YEAR"], @"(1[89]\d\d|200\d)")).Success) a = int.Parse(ym.Value);
            string s = Descrivi(v, grigia); int q = s.IndexOf(". The viewer is"); s = s.Substring(0, q) + ". ";
            if (dentro) s += "The viewer is standing inside this same room at that very moment: the same walls, windows, furniture and ceiling continue all around, also behind the viewer, with the ceiling above and the floor below. ";
            else if (vi.Contains("aerial")) s += "The viewer floats high in the air at the same height as the camera: the same landscape lies far below in every direction, also behind the viewer and straight down, seen from above up to a distant horizon. ";
            else if (alto) s += "The viewer stands on a high open hillside at the same height as the camera: the same landscape lies far below in every direction, also behind, up to a distant horizon, with only grass and a few trees near the viewer. ";
            else s += "The viewer is standing there at that very moment, and the same place continues naturally in every direction, also behind the viewer. ";
            if (neve) s += "Winter: thick white snow covers all the ground under the viewer and everything around and behind, roads, fields, roofs and bare trees, in every direction. ";
            else if (!dentro && !alto) s += "The ground under and around the viewer is " + te + ", the same as in the photo. ";
            /* niente doppioni: chiesa, campanile o ponte sono gia' nella foto */
            ar = string.Join(". ", Array.FindAll(ar.Split(';', '.'), delegate (string z) { return z.Trim().Length > 2 && !Regex.IsMatch(z, UNICI, RegexOptions.IgnoreCase); }));
            if (ar.Length > 8) s += ar.TrimEnd('.', ' ') + ". ";
            if (!dentro && ci.Length > 2 && !ci.StartsWith("none")) s += "The whole sky is " + ci.TrimEnd('.') + ", exactly the same tone and brightness as in the photo, up to the zenith. ";
            if (lu.Length > 2) s += "Light: " + lu.TrimEnd('.') + ". ";
            s += "The photo is part of the scene, not a poster, billboard or frame. Empty foreground around the viewer.";
            if (a == 0) return s + " Everything around belongs to the same years as the photo.";
            if (alto || dentro || neve) return s + " The year is " + a + ", like a vintage photograph of the time brought back to life" + (dentro ? ", with furniture and clothes of those years." : a < 1920 ? ", with old farmhouses and dirt roads." : a < 1970 ? ", with small old houses with tiled roofs, farmhouses, fields and country roads." : ", with houses of those years, fields and roads.");
            return s + Epoca(a);
        }
        static string Q(string s) { return s.Replace('\\', '/').Replace("\"", "'"); }
        const string ORDINE = "Fill the green spaces according to the image. Outpaint as a seamless 360 equirectangular panorama (2:1). Keep the horizon level. Match left and right edges. ";

        static void Una(Voce v, string sd, string m)
        {
            string la = Path.Combine(Foto.Dati(), "scena_lavoro"), tela = Path.Combine(la, "tela.png"), esce = Path.Combine(la, "esce.png"), dgl = Path.Combine(la, "scena.dgl"), mf = Foto.FileMigliore(v);
            Migliora.Pulisci(la); double[] mar; bool grigia, tinta; Bitmap foto; double tw, th;
            Bitmap orig; try { orig = Migliora.Leggi(v.Percorso); } catch { if (!File.Exists(mf)) throw; orig = Migliora.Leggi(mf); }
            using (orig)
            {
                mar = Margine(orig); grigia = Migliora.BiancoNero(orig); tinta = !grigia && !Colorata(v) && Tinta(orig);
                if (File.Exists(mf)) using (Bitmap b = Migliora.Leggi(mf)) foto = Ritaglia(b, mar); else foto = Ritaglia(orig, mar);
            }
            using (foto)
            {
                Dictionary<string, string> visto = Guarda(v, foto, m, la);
                Apertura(foto.Width, foto.Height, out tw, out th);
                using (Bitmap g = Migliora.Disegna(foto, foto.Width, foto.Height, grigia || tinta, null)) using (Bitmap t = Tela(g, tw, th)) t.Save(tela, ImageFormat.Png);
                string k = File.ReadAllText(Path.Combine(Program.AppDir(), "scena.dgl"));
                foreach (string n in new string[] { "krea2.gguf", "qwen3vl.gguf", "mmproj.gguf", "vae.safetensors", "lora/krea2_360.safetensors" }) k = k.Replace("\"" + n + "\"", "\"" + Q(Path.Combine(m, n)) + "\"");
                k = k.Replace("\"in.png\"", "\"" + Q(tela) + "\"").Replace("\"out.png\"", "\"" + Q(esce) + "\"").Replace("prompts = [\"\"]", "prompts = [\"" + ORDINE + Q(Descrivi(v, grigia || tinta, visto)) + "\"]");
                int st = 0; byte[] p = null; double meglio = 1e9;
                bool pannello = false;
                for (int giro = 0; giro < 2 && meglio > 1; giro++)
                {
                    /* se era venuto un cartellone, all'IA si da' solo il centro della foto: senza bordi e scritte non lo scambia per un quadro */
                    if (pannello) using (Bitmap g = Migliora.Disegna(foto, foto.Width, foto.Height, grigia || tinta, null)) using (Bitmap c = g.Clone(new Rectangle((int)(g.Width * .1), (int)(g.Height * .1), (int)(g.Width * .8), (int)(g.Height * .8)), PixelFormat.Format24bppRgb)) using (Bitmap t = Tela(c, tw * .8, th * .8)) t.Save(tela, ImageFormat.Png);
                    if (File.Exists(esce)) File.Delete(esce);
                    File.WriteAllText(dgl, giro == 0 ? k : k.Replace("seed = 77\n", "seed = 178\n").Replace("seed = 77\r", "seed = 178\r"), new UTF8Encoding(false));
                    StringBuilder o = new StringBuilder(); int cod = Esegui(sd, "-M dgl --script \"" + dgl + "\"", m, o); if (stop) throw new OperationCanceledException();
                    File.WriteAllText(Path.Combine(Foto.Dati(), "ultimo_motore.txt"), o.ToString());
                    if (!File.Exists(esce)) { if (p != null) break; string e = o.ToString(); throw new Exception("il motore non ha disegnato (" + cod + "): " + e.Substring(Math.Max(0, e.Length - 500))); }
                    int s1; byte[] p1; using (Bitmap b = Migliora.Leggi(esce)) { if (b.Width != W || b.Height != H) throw new Exception("misura inattesa"); p1 = Punti(b, out s1); pannello = Cartellone(b, m, la); }
                    Verde(p1, s1); double q1 = Sporco(p1, s1, tw, th, grigia || tinta), q2 = Stacco(p1, s1, foto, tw, th), q = Math.Max(q1, q2) + (pannello ? 5 : 0); File.AppendAllText(Path.Combine(Foto.Dati(), "controlli.txt"), v.Chiave + " giro " + (giro + 1) + (pannello ? " CARTELLONE" : "") + (grigia ? " grigia " : tinta ? " tinta " : " colori ") + q1.ToString("0.00", CultureInfo.InvariantCulture) + " stacco " + q2.ToString("0.00", CultureInfo.InvariantCulture) + " " + v.Nome + "\r\n");
                    if (q < meglio) { meglio = q; p = p1; st = s1; }
                }
                Filo(p, st, tw, th); if (tinta) Tonalita(p, st, foto); Accorda(p, st, foto, tw, th); Cura(p, st, W, H, tw, th); Ingrandisci(p, st, grigia, la, Path.Combine(Dir(), v.Chiave + ".jpg"));
                CultureInfo ci = CultureInfo.InvariantCulture; string[] rr = new string[6];
                for (int i = 0; i < 6; i++) rr[i] = (i < 4 ? mar[i] : i == 4 ? tw : th).ToString("0.00000", ci);
                File.WriteAllText(Path.Combine(Dir(), v.Chiave + ".txt"), string.Join(",", rr)); File.WriteAllText(Segno(v), "ok");
            }
        }
        /* fino a 4096x2048; i due bordi si toccano dietro di te, quindi si lavora con un po' di giro in piu' */
        static void Ingrandisci(byte[] p, int st, bool grigia, string la, string fin)
        {
            const int P = 32, L = W + 2 * P; string a = Path.Combine(la, "a"), z = Path.Combine(la, "z"), ia = Path.Combine(Program.AppDir(), "ia"), s1 = Path.Combine(a, "s.png"), s2 = Path.Combine(z, "s.png");
            Migliora.Pulisci(a); Migliora.Pulisci(z); byte[] q = new byte[L * 3 * H];
            for (int y = 0; y < H; y++) for (int x = 0; x < L; x++) for (int i = 0; i < 3; i++) q[(y * L + x) * 3 + i] = p[y * st + (x - P + W) % W * 3 + i];
            using (Bitmap b = Immagine(q, L, H, L * 3)) b.Save(s1, ImageFormat.Png);
            Esegui(Path.Combine(ia, "realesrgan-ncnn-vulkan.exe"), "-i \"" + a + "\" -o \"" + z + "\" -n realesrgan-x4plus -s 4 -f png", ia, new StringBuilder()); if (stop) throw new OperationCanceledException();
            using (Bitmap b = Migliora.Leggi(File.Exists(s2) ? s2 : s1))
            {
                double s = (double)b.Width / L;
                using (Bitmap r = b.Clone(new Rectangle((int)(P * s), 0, (int)(W * s), b.Height), PixelFormat.Format24bppRgb)) using (Bitmap f = Migliora.Disegna(r, 4096, 2048, grigia, null)) using (EncoderParameters ep = new EncoderParameters(1))
                {
                    ep.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, 88L);
                    f.Save(fin + ".tmp", Array.Find(ImageCodecInfo.GetImageEncoders(), delegate (ImageCodecInfo x) { return x.MimeType == "image/jpeg"; }), ep);
                }
            }
            if (File.Exists(fin)) File.Delete(fin); File.Move(fin + ".tmp", fin);
        }

        // ---------------- tutte, riprendendo da dove si era rimasti ----------------
        static bool Colorata(Voce v) { return Regex.IsMatch(v.Nome, @"(^|[^a-z])colou?r[ie]?([^a-z]|$)", RegexOptions.IgnoreCase); }
        static string Durata(double min) { return min < 90 ? Math.Max(1, (int)min) + " minuti" : (min / 60).ToString("0.0") + " ore"; }
        public static void Tutte(Action<string> dico, Action fatta)
        {
            Ripulisci(); InCorso = true; stop = false; int ko = 0, n = 0, difila = 0; SetThreadExecutionState(0x80000001);
            try
            {
                string m = Cartella(), sd = Prepara(m, dico); List<Voce> tutte = Foto.Vista(), da = tutte.FindAll(delegate (Voce v) { return FilePronto(v) == null || DaRifare(v); });
                /* prima Mozzo, poi Bergamo, poi le altre; in ogni gruppo prima le versioni a colori */
                List<Voce> ord = new List<Voce>(); for (int g = 0; g < 6; g++) ord.AddRange(da.FindAll(delegate (Voce v) { return v.Turno * 2 + (Colorata(v) ? 0 : 1) == g; }));
                int pronte = tutte.Count - da.Count, viste = 0; double minuti = 0;
                foreach (Voce v in ord)
                {
                    viste++; DateTime t0 = DateTime.Now;
                    if (stop) break; if (File.Exists(Segno(v)) && FilePronto(v) != null) { pronte++; continue; }
                    try { if (Ritocca(v, m)) { pronte++; continue; } } catch (OperationCanceledException) { break; } catch (Exception e) { dico("Ritocco non riuscito: " + e.Message); }
                    string resta = n == 0 ? "" : " - mancano circa " + Durata(minuti / n * (ord.Count - viste + 1));
                    dico("Ricostruisco " + (pronte + 1) + " di " + tutte.Count + ": " + v.Nome + resta);
                    /* si ripuliscono poche foto alla volta, appena prima di completarle */
                    if (!File.Exists(Foto.FileMigliore(v)) && !Migliora.InCorso) { int q = ord.IndexOf(v); Migliora.Queste(delegate (string t) { }, ord.GetRange(q, Math.Min(6, ord.Count - q))); if (stop) break; }
                    try { Una(v, sd, m); minuti += (DateTime.Now - t0).TotalMinutes; pronte++; n++; difila = 0; if (fatta != null) fatta(); }
                    catch (OperationCanceledException) { break; }
                    catch (Exception e) { ko++; dico("Non riuscita: " + v.Nome + " - " + e.Message); if (++difila >= 3) { dico("Mi fermo dopo 3 errori di fila."); break; } }
                }
                dico((stop ? "Fermato. " : "Finito. ") + "Scenari pronti: " + pronte + " di " + tutte.Count + (ko > 0 ? " (" + ko + " non riusciti)" : "") + ".");
            }
            catch (OperationCanceledException) { dico("Fermato: riprendera' da qui."); }
            finally { InCorso = false; SetThreadExecutionState(0x80000000); }
        }
        /* per le prove automatiche: legge la risposta e scrive la richiesta */
        public static string ProvaVista(string foto, string dove, string testo)
        {
            Voce v = new Voce(); v.Percorso = foto; v.Nome = Path.GetFileName(foto); v.Chiave = "PROVA"; Directory.CreateDirectory(Dir()); string f = Path.Combine(Dir(), "PROVA.vista"); File.WriteAllText(f, testo);
            try { using (Bitmap b = Migliora.Leggi(foto)) return Descrivi(v, false, Guarda(v, b, dove, dove)); } finally { File.Delete(f); }
        }
        /* per le prove automatiche: tutto quello che non richiede la scheda video */
        public static void Prova(string foto, string dove)
        {
            using (Bitmap o = Migliora.Leggi(foto))
            {
                double[] m = Margine(o); double tw, th; using (Bitmap f = Ritaglia(o, m))
                {
                    Apertura(f.Width, f.Height, out tw, out th); using (Bitmap t = Tela(f, tw, th))
                    {
                        t.Save(Path.Combine(dove, "tela.png"), ImageFormat.Png); int st; byte[] p = Punti(t, out st); for (int i = 0; i < p.Length; i += 3 * 7) { p[i] = 90; p[i + 1] = 100; p[i + 2] = 95; }
                        Verde(p, st); double sp = Sporco(p, st, tw, th, true); if (Tinta(o)) Tonalita(p, st, f); Filo(p, st, tw, th); Accorda(p, st, f, tw, th); Cura(p, st, W, H, tw, th); File.WriteAllText(Path.Combine(dove, "controllo.txt"), Tinta(o) + " " + sp.ToString("0.00", CultureInfo.InvariantCulture) + " " + Stacco(p, st, f, tw, th).ToString("0.00", CultureInfo.InvariantCulture)); using (Bitmap b = Immagine(p, W, H, st)) b.Save(Path.Combine(dove, "accordata.png"), ImageFormat.Png);
                    }
                }
                File.WriteAllText(Path.Combine(dove, "misure.txt"), string.Join(" ", Array.ConvertAll(m, delegate (double x) { return x.ToString("0.000", CultureInfo.InvariantCulture); })) + " " + tw.ToString("0.000", CultureInfo.InvariantCulture) + " " + th.ToString("0.000", CultureInfo.InvariantCulture));
            }
        }
    }
}
