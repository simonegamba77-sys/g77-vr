package it.g77.foto360;

import java.io.*;
import java.net.*;
import java.util.*;

/**
 * G77 Foto 360 - by Simone Gamba
 * Piccolo server dentro il visore: da' al browser la pagina dell'app e le foto copiate dal PC.
 * Risponde solo al visore stesso (127.0.0.1), niente esce in rete.
 */
public abstract class Server {
    public static final int PORTA = 8787;
    private final File cartella;
    private ServerSocket s;
    /** parola segreta data dal cavo USB: senza, nessuno puo' scrivere */
    public volatile String chiave;
    public volatile long ultima = System.currentTimeMillis();

    public Server(File cartella) { this.cartella = cartella; }

    /** file della pagina, null se non esiste */
    protected abstract InputStream web(String percorso) throws IOException;

    public synchronized void avvia() throws IOException {
        if (s != null) return;
        final ServerSocket q = new ServerSocket();
        q.setReuseAddress(true);
        q.bind(new InetSocketAddress(InetAddress.getByAddress(new byte[]{127, 0, 0, 1}), PORTA), 50);
        s = q;
        Thread t = new Thread(new Runnable() { public void run() {
            while (!q.isClosed()) try {
                final Socket c = q.accept();
                new Thread(new Runnable() { public void run() { try { rispondi(c); } catch (Exception e) { /* il browser ha chiuso */ } finally { try { c.close(); } catch (IOException e) { } } } }).start();
            } catch (IOException e) { if (!q.isClosed()) try { Thread.sleep(100); } catch (InterruptedException i) { return; } }
        } });
        t.setDaemon(true); t.start();
    }

    public synchronized void ferma() { if (s != null) try { s.close(); } catch (IOException e) { } s = null; }

    static final String[] TIPI = {"foto", "migliorate", "scene"};

    static String riga(InputStream i) throws IOException {
        StringBuilder b = new StringBuilder(); int c;
        while ((c = i.read()) >= 0 && c != '\n') { if (c != '\r') b.append((char) c); if (b.length() > 8192) throw new IOException("riga lunga"); }
        return c < 0 && b.length() == 0 ? null : b.toString();
    }

    private void rispondi(Socket c) throws IOException {
        c.setSoTimeout(15000); InputStream in = new BufferedInputStream(c.getInputStream()); String r = riga(in); if (r == null) return;
        String host = "", orig = "", mia = "", l; long lung = -1;
        while ((l = riga(in)) != null && l.length() > 0) { String m = l.toLowerCase(Locale.ROOT); if (m.startsWith("host:")) host = m.substring(5).trim(); else if (m.startsWith("origin:")) orig = m.substring(7).trim(); else if (m.startsWith("x-g77:")) mia = l.substring(6).trim(); else if (m.startsWith("content-length:")) lung = Long.parseLong(m.substring(15).trim()); }
        String[] p = r.split(" "); if (p.length < 2) return; String u = URLDecoder.decode(p[1].split("\\?")[0].replace("+", "%2B"), "UTF-8");
        ultima = System.currentTimeMillis(); OutputStream o = new BufferedOutputStream(c.getOutputStream(), 65536);
        boolean mio = host.matches("(localhost|127\\.0\\.0\\.1)(:[0-9]+)?") && (orig.isEmpty() || orig.equals("http://" + host));
        if (!mio || u.contains("..") || u.contains("\\")) { manda(o, "403 Forbidden", "text/plain", -1, new ByteArrayInputStream(new byte[0]), p[0]); return; }
        if (p[0].equals("PUT")) {
            boolean ok = chiave != null && chiave.length() >= 16 && chiave.equals(mia) && lung >= 0; if (ok) ok = salva(u, in, lung);
            manda(o, ok ? "200 OK" : "403 Forbidden", "text/plain", 0, new ByteArrayInputStream(new byte[0]), p[0]); return;
        }
        InputStream d = null; long n = -1; String tipo = "application/octet-stream";
        if (u.equals("/ha")) { StringBuilder h = new StringBuilder(); for (String g : TIPI) { File[] f = new File(cartella, g).listFiles(); if (f != null) for (File x : f) h.append(g).append('/').append(x.getName()).append(' ').append(x.length()).append('\n'); } byte[] b = h.toString().getBytes("US-ASCII"); d = new ByteArrayInputStream(b); n = b.length; tipo = "text/plain"; }
        else if (u.equals("/conta")) { byte[] b = conta().getBytes("UTF-8"); d = new ByteArrayInputStream(b); n = b.length; tipo = "text/plain"; }
        else if (u.equals("/lista.json") || u.matches("/(foto|migliorata|scena)/[0-9A-F]{24}")) {
            File f = file(u);
            if (f.isFile()) { d = new FileInputStream(f); n = f.length(); }
            else if (u.equals("/lista.json")) { byte[] b = "{\"lavora\":false,\"foto\":[]}".getBytes("UTF-8"); d = new ByteArrayInputStream(b); n = b.length; }
            tipo = u.equals("/lista.json") ? "application/json" : u.startsWith("/f") ? tipo : "image/jpeg";
        } else {
            String f = u.equals("/") || u.equals("/foto360/") || u.equals("/foto360/index.html") ? "foto360/apri.html" : u.substring(1); if (f.endsWith("/")) f += "index.html"; d = web(f);
            tipo = f.endsWith(".html") ? "text/html; charset=utf-8" : f.endsWith(".js") || f.endsWith(".mjs") ? "text/javascript; charset=utf-8" : f.endsWith(".wasm") ? "application/wasm" : f.endsWith(".jpg") ? "image/jpeg" : f.endsWith(".png") ? "image/png" : f.endsWith(".json") ? "application/json" : tipo;
        }
        if (d == null) manda(o, "404 Not Found", "text/plain", 0, new ByteArrayInputStream(new byte[0]), p[0]); else try { manda(o, "200 OK", tipo, n, d, p[0]); } finally { d.close(); }
    }

    private File file(String u) { return u.startsWith("/migliorata/") ? new File(cartella, "migliorate/" + u.substring(12) + ".jpg") : u.startsWith("/scena/") ? new File(cartella, "scene/" + u.substring(7) + ".jpg") : new File(cartella, u.substring(1)); }

    /** riceve un file dal PC; "/svuota" toglie le foto di prima */
    private boolean salva(String u, InputStream in, long n) throws IOException {
        for (String c : TIPI) new File(cartella, c).mkdirs();
        if (u.equals("/tieni")) { /* elenco dei file da tenere: gli altri (foto tolte dal PC) si cancellano */
            if (n > 4000000) return false; byte[] b = new byte[(int) n]; int m = 0, k; while (m < n && (k = in.read(b, m, (int) n - m)) > 0) m += k; if (m != n) return false;
            Set<String> s = new HashSet<String>(Arrays.asList(new String(b, "US-ASCII").split("\n")));
            for (String c : TIPI) { File[] l = new File(cartella, c).listFiles(); if (l != null) for (File f : l) if (!s.contains(c + "/" + f.getName())) f.delete(); } return true;
        }
        if (!u.equals("/lista.json") && !u.matches("/(foto|migliorata|scena)/[0-9A-F]{24}")) return false;
        File f = file(u), t = new File(cartella, "arrivo-" + Thread.currentThread().getId()); long m = 0; byte[] b = new byte[65536]; int k;
        FileOutputStream o = new FileOutputStream(t);
        try { while (m < n && (k = in.read(b, 0, (int) Math.min(b.length, n - m))) > 0) { o.write(b, 0, k); m += k; } } finally { o.close(); }
        if (m != n) { t.delete(); return false; } f.delete(); return t.renameTo(f);
    }

    private void manda(OutputStream o, String stato, String tipo, long n, InputStream d, String metodo) throws IOException {
        o.write(("HTTP/1.1 " + stato + "\r\nContent-Type: " + tipo + "\r\n" + (n >= 0 ? "Content-Length: " + n + "\r\n" : "") + "Cache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n").getBytes("US-ASCII"));
        if (!metodo.equals("HEAD")) { byte[] b = new byte[65536]; int k; while ((k = d.read(b)) > 0) { o.write(b, 0, k); ultima = System.currentTimeMillis(); } } o.flush();
    }

    /** quante foto l'app riesce davvero a leggere: "foto migliorate scene" */
    String conta() {
        int[] t = new int[3]; String[] c = TIPI;
        for (int k = 0; k < 3; k++) { File[] l = new File(cartella, c[k]).listFiles(); if (l != null) for (File f : l) if (f.isFile() && f.length() > 0 && f.canRead()) try { FileInputStream i = new FileInputStream(f); try { if (i.read() >= 0) t[k]++; } finally { i.close(); } } catch (IOException e) { } }
        return t[0] + " " + t[1] + " " + t[2];
    }
}
