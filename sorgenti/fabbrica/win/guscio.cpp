// G77 - guscio per le app di Windows, by Simone Gamba. L'app e' in fondo all'exe; WebView2 (gia' in Windows 11) la mostra.
#define UNICODE
#define _UNICODE
#include <windows.h>
#include <shlobj.h>
#include <shellapi.h>
#include <shlwapi.h>
#include <dwmapi.h>
#include <wrl.h>
#include <string>
#include <vector>
#include <map>
#include "WebView2.h"
using namespace Microsoft::WRL;
typedef std::vector<BYTE> Dati;
static std::map<std::wstring, Dati> FILES;
static std::wstring TITOLO, CODICE;
static Dati ICONA;
static ComPtr<ICoreWebView2Controller> ctrl;
static ComPtr<ICoreWebView2> web;
static ComPtr<ICoreWebView2Environment> amb;
static const std::wstring ORIGINE = L"https://app.g77/";

static std::wstring largo(const char* s, int n) {
    int k = MultiByteToWideChar(CP_UTF8, 0, s, n, nullptr, 0); std::wstring r(k, 0);
    MultiByteToWideChar(CP_UTF8, 0, s, n, &r[0], k); return r;
}
static bool leggi() {
    wchar_t p[32768]; GetModuleFileNameW(nullptr, p, 32768);
    HANDLE f = CreateFileW(p, GENERIC_READ, FILE_SHARE_READ, nullptr, OPEN_EXISTING, 0, nullptr);
    if (f == INVALID_HANDLE_VALUE) return false;
    LARGE_INTEGER g; GetFileSizeEx(f, &g); DWORD l; BYTE c[16]; LARGE_INTEGER q;
    q.QuadPart = g.QuadPart - 16; SetFilePointerEx(f, q, nullptr, FILE_BEGIN);
    if (!ReadFile(f, c, 16, &l, nullptr) || l != 16 || memcmp(c, "G77APP01", 8)) { CloseHandle(f); return false; }
    ULONGLONG n = *(ULONGLONG*)(c + 8); if (n > (ULONGLONG)g.QuadPart - 16 || n > 0x7fffffff) { CloseHandle(f); return false; }
    Dati b((size_t)n); q.QuadPart = g.QuadPart - 16 - n; SetFilePointerEx(f, q, nullptr, FILE_BEGIN);
    bool ok = ReadFile(f, b.data(), (DWORD)n, &l, nullptr) && l == n; CloseHandle(f); if (!ok) return false;
    size_t i = 0; bool male = false;
    auto pezzo = [&](size_t& da, size_t& lungo) { if (i + 4 > b.size()) { male = true; da = lungo = 0; return; } lungo = *(DWORD*)&b[i]; i += 4; da = i; if (lungo > b.size() - i) { male = true; lungo = 0; return; } i += lungo; };
    size_t a, k; pezzo(a, k); if (male) return false; TITOLO = largo((char*)b.data() + a, (int)k);
    pezzo(a, k); if (male) return false; CODICE = largo((char*)b.data() + a, (int)k);
    pezzo(a, k); if (male) return false; ICONA.assign(b.begin() + a, b.begin() + a + k);
    while (i < b.size()) { pezzo(a, k); if (male) return false; std::wstring nome = largo((char*)b.data() + a, (int)k); pezzo(a, k); if (male) return false; FILES[nome] = Dati(b.begin() + a, b.begin() + a + k); }
    return FILES.count(L"index.html") > 0;
}
static HICON icona(int lato) {
    if (ICONA.size() < 22) return nullptr; WORD n = *(WORD*)&ICONA[4]; int meglio = -1, d = 99999;
    for (int j = 0; j < n && 6 + 16 * (size_t)(j + 1) <= ICONA.size(); j++) { int w = ICONA[6 + 16 * j]; if (!w) w = 256; if (abs(w - lato) < d) { d = abs(w - lato); meglio = j; } }
    if (meglio < 0) return nullptr; BYTE* e = &ICONA[6 + 16 * meglio]; DWORD lung = *(DWORD*)(e + 8), dove = *(DWORD*)(e + 12);
    if ((size_t)dove + lung > ICONA.size()) return nullptr;
    return CreateIconFromResourceEx(&ICONA[dove], lung, TRUE, 0x30000, lato, lato, 0);
}
static const wchar_t* tipo(const std::wstring& n) {
    size_t p = n.rfind(L'.'); std::wstring e = p == std::wstring::npos ? L"" : n.substr(p + 1);
    if (e == L"html") return L"text/html; charset=utf-8"; if (e == L"js") return L"text/javascript; charset=utf-8"; if (e == L"css") return L"text/css; charset=utf-8";
    if (e == L"json") return L"application/json; charset=utf-8"; if (e == L"png") return L"image/png"; if (e == L"jpg" || e == L"jpeg") return L"image/jpeg"; if (e == L"svg") return L"image/svg+xml";
    if (e == L"webp") return L"image/webp"; if (e == L"mp3") return L"audio/mpeg"; if (e == L"wav") return L"audio/wav"; if (e == L"mp4") return L"video/mp4"; return L"application/octet-stream";
}
static void rispondi(ICoreWebView2WebResourceRequestedEventArgs* a) {
    ComPtr<ICoreWebView2WebResourceRequest> r; a->get_Request(&r); LPWSTR u = nullptr; r->get_Uri(&u); std::wstring s = u ? u : L""; CoTaskMemFree(u);
    if (s.compare(0, ORIGINE.size(), ORIGINE)) return; s = s.substr(ORIGINE.size()); s = s.substr(0, s.find_first_of(L"?#"));
    std::vector<wchar_t> v(s.begin(), s.end()); v.push_back(0); UrlUnescapeInPlace(v.data(), URL_UNESCAPE_AS_UTF8); s = v.data(); if (s.empty()) s = L"index.html";
    auto t = FILES.find(s); ComPtr<ICoreWebView2WebResourceResponse> o;
    if (t == FILES.end()) amb->CreateWebResourceResponse(nullptr, 404, L"Manca", L"", &o);
    else { ComPtr<IStream> st; st.Attach(SHCreateMemStream(t->second.data(), (UINT)t->second.size())); std::wstring h = std::wstring(L"Content-Type: ") + tipo(s); amb->CreateWebResourceResponse(st.Get(), 200, L"OK", h.c_str(), &o); }
    a->put_Response(o.Get());
}
static bool fuori(LPCWSTR u) { std::wstring s = u ? u : L""; if (!s.compare(0, 8, L"https://") || !s.compare(0, 7, L"http://") || !s.compare(0, 7, L"mailto:")) { ShellExecuteW(nullptr, L"open", s.c_str(), nullptr, nullptr, SW_SHOWNORMAL); return true; } return false; }
static bool tuttoSchermo = false; static WINDOWPLACEMENT posto = { sizeof(posto) };
static void schermo(HWND w, bool si) {
    if (si == tuttoSchermo) return; tuttoSchermo = si; LONG s = GetWindowLongW(w, GWL_STYLE);
    if (si) { MONITORINFO m = { sizeof(m) }; GetWindowPlacement(w, &posto); GetMonitorInfoW(MonitorFromWindow(w, MONITOR_DEFAULTTOPRIMARY), &m); SetWindowLongW(w, GWL_STYLE, s & ~WS_OVERLAPPEDWINDOW); SetWindowPos(w, HWND_TOP, m.rcMonitor.left, m.rcMonitor.top, m.rcMonitor.right - m.rcMonitor.left, m.rcMonitor.bottom - m.rcMonitor.top, SWP_NOOWNERZORDER | SWP_FRAMECHANGED); }
    else { SetWindowLongW(w, GWL_STYLE, s | WS_OVERLAPPEDWINDOW); SetWindowPlacement(w, &posto); SetWindowPos(w, nullptr, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_FRAMECHANGED); }
}
static void manca(HWND w) {
    if (MessageBoxW(w, L"Manca WebView2 di Microsoft, che serve per aprire il programma.\nApro la pagina per scaricarlo?", TITOLO.c_str(), MB_YESNO | MB_ICONINFORMATION) == IDYES) ShellExecuteW(nullptr, L"open", L"https://developer.microsoft.com/microsoft-edge/webview2/", nullptr, nullptr, SW_SHOWNORMAL);
    DestroyWindow(w);
}
static void apri(HWND w) {
    PWSTR l = nullptr; SHGetKnownFolderPath(FOLDERID_LocalAppData, 0, nullptr, &l); std::wstring d = std::wstring(l) + L"\\G77 App\\" + CODICE; CoTaskMemFree(l);
    SHCreateDirectoryExW(nullptr, d.c_str(), nullptr);
    HRESULT h = CreateCoreWebView2EnvironmentWithOptions(nullptr, d.c_str(), nullptr, Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>([w](HRESULT r, ICoreWebView2Environment* e) -> HRESULT {
        if (FAILED(r) || !e) { manca(w); return S_OK; } amb = e;
        e->CreateCoreWebView2Controller(w, Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>([w](HRESULT r2, ICoreWebView2Controller* c) -> HRESULT {
            if (FAILED(r2) || !c) { manca(w); return S_OK; }
            ctrl = c; c->get_CoreWebView2(&web); RECT q; GetClientRect(w, &q); c->put_Bounds(q);
            ComPtr<ICoreWebView2Settings> s; web->get_Settings(&s); s->put_AreDevToolsEnabled(FALSE); s->put_IsStatusBarEnabled(FALSE); s->put_AreDefaultContextMenusEnabled(TRUE);
            EventRegistrationToken t; web->AddWebResourceRequestedFilter(L"https://app.g77/*", COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL);
            web->add_WebResourceRequested(Callback<ICoreWebView2WebResourceRequestedEventHandler>([](ICoreWebView2*, ICoreWebView2WebResourceRequestedEventArgs* a) -> HRESULT { rispondi(a); return S_OK; }).Get(), &t);
            web->add_NewWindowRequested(Callback<ICoreWebView2NewWindowRequestedEventHandler>([](ICoreWebView2*, ICoreWebView2NewWindowRequestedEventArgs* a) -> HRESULT { LPWSTR u = nullptr; a->get_Uri(&u); if (fuori(u)) a->put_Handled(TRUE); CoTaskMemFree(u); return S_OK; }).Get(), &t);
            web->add_NavigationStarting(Callback<ICoreWebView2NavigationStartingEventHandler>([](ICoreWebView2*, ICoreWebView2NavigationStartingEventArgs* a) -> HRESULT { LPWSTR u = nullptr; a->get_Uri(&u); std::wstring s = u ? u : L""; if (s.compare(0, ORIGINE.size(), ORIGINE) && fuori(u)) a->put_Cancel(TRUE); CoTaskMemFree(u); return S_OK; }).Get(), &t);
            web->add_ContainsFullScreenElementChanged(Callback<ICoreWebView2ContainsFullScreenElementChangedEventHandler>([w](ICoreWebView2* v, IUnknown*) -> HRESULT { BOOL b = FALSE; v->get_ContainsFullScreenElement(&b); schermo(w, b != FALSE); return S_OK; }).Get(), &t);
            web->add_WindowCloseRequested(Callback<ICoreWebView2WindowCloseRequestedEventHandler>([w](ICoreWebView2*, IUnknown*) -> HRESULT { DestroyWindow(w); return S_OK; }).Get(), &t);
            web->Navigate((ORIGINE + L"index.html").c_str()); c->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC); return S_OK;
        }).Get()); return S_OK;
    }).Get());
    if (FAILED(h)) manca(w);
}
static LRESULT CALLBACK proc(HWND w, UINT m, WPARAM a, LPARAM b) {
    if (m == WM_SIZE && ctrl) { RECT q; GetClientRect(w, &q); ctrl->put_Bounds(q); return 0; }
    if (m == WM_SETFOCUS && ctrl) { ctrl->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC); return 0; }
    if (m == WM_MOVE && ctrl) ctrl->NotifyParentWindowPositionChanged();
    if (m == WM_DESTROY) { if (ctrl) ctrl->Close(); PostQuitMessage(0); return 0; }
    return DefWindowProcW(w, m, a, b);
}
int WINAPI wWinMain(HINSTANCE h, HINSTANCE, PWSTR, int) {
    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2); CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    if (!leggi()) { MessageBoxW(nullptr, L"Il file dell'app e' incompleto: crealo di nuovo con G77 Uno.", L"G77", MB_ICONERROR); return 1; }
    WNDCLASSEXW c = { sizeof(c) }; c.lpfnWndProc = proc; c.hInstance = h; c.lpszClassName = L"G77App"; c.hCursor = LoadCursorW(nullptr, IDC_ARROW); c.hbrBackground = CreateSolidBrush(RGB(28, 28, 30));
    c.hIcon = icona(48); c.hIconSm = icona(16); RegisterClassExW(&c);
    UINT p = GetDpiForSystem(); int lw = MulDiv(1180, p, 96), lh = MulDiv(780, p, 96); RECT a; SystemParametersInfoW(SPI_GETWORKAREA, 0, &a, 0); lw = min(lw, a.right - a.left); lh = min(lh, a.bottom - a.top);
    HWND w = CreateWindowExW(0, c.lpszClassName, TITOLO.c_str(), WS_OVERLAPPEDWINDOW, a.left + (a.right - a.left - lw) / 2, a.top + (a.bottom - a.top - lh) / 2, lw, lh, nullptr, nullptr, h, nullptr);
    BOOL si = TRUE; DwmSetWindowAttribute(w, 20, &si, sizeof(si)); ShowWindow(w, SW_SHOW); UpdateWindow(w); apri(w);
    MSG m; while (GetMessageW(&m, nullptr, 0, 0) > 0) { TranslateMessage(&m); DispatchMessageW(&m); } return 0;
}
