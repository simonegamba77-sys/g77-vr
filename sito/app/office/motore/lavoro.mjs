import { loadPyodide } from "./pyodide.mjs";
const base = new URL("./", import.meta.url).href;
const pronto = (async () => {
  const py = await loadPyodide({ indexURL: base });
  await py.loadPackage(["lxml", "pillow", ...["et_xmlfile-2.0.0-py3-none-any", "openpyxl-3.1.5-py2.py3-none-any", "python_docx-1.2.0-py3-none-any", "python_pptx-1.0.2-py3-none-any", "typing_extensions-4.16.0-py3-none-any", "xlsxwriter-3.3.7-py3-none-any"].map(x => base + x + ".whl")], { messageCallback() {} });
  py.FS.mkdirTree("/g77");
  py.unpackArchive(await (await fetch(base + "g77.zip")).arrayBuffer(), "zip", { extractDir: "/g77" });
  py.runPython("import sys; sys.path.insert(0,'/g77'); import ponte");
  return { py, m: py.pyimport("ponte") };
})();
pronto.then(() => postMessage({ pronto: 1 }), e => postMessage({ pronto: 0, err: String(e) }));
let coda = Promise.resolve();
onmessage = e => { coda = coda.then(async () => {
  const { id, f, a } = e.data;
  try {
    const { py, m } = await pronto; let r;
    if (f === "metti") r = m.metti(a[0], a[1]);
    else if (f === "leggi") { const x = m.leggi(a[0]); r = x.toJs(); x.destroy(); }
    else r = m.chiama(a[0], a[1]);
    postMessage({ id, r });
  } catch (err) { postMessage({ id, err: String(err.message || err) }); }
}); };
