import { useCallback, useEffect, useState, useRef } from "react";
import { auth } from "../../config/firebase";
import "./LabOrdersPanel.css";

const API = (import.meta.env.VITE_LABNOVA_BRIDGE_URL || "").replace(/\/+$/, "");
const labels = { sent: "أُرسل للمعمل", accepted: "استلمه المعمل", result_ready: "النتيجة معتمدة" };

async function request(path, body) {
  if (!auth.currentUser) throw new Error("سجّل الدخول مرة أخرى.");
  const token = await auth.currentUser.getIdToken();
  const response = await fetch(API + "/bridge/v1" + path, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(response.status >= 500 ? "خدمة ربط المعمل غير متاحة حاليًا." : (data?.message || "تعذّر إتمام الطلب."));
  }
  return response.json();
}

export default function LabOrdersPanel({ clinicId, patientId }) {
  const clinicPath = "/clinics/" + encodeURIComponent(clinicId);
  const ordersPath = clinicPath + "/patients/" + encodeURIComponent(patientId) + "/orders";
  const [orders, setOrders] = useState([]);
  const [labs, setLabs] = useState([]);
  const [labId, setLabId] = useState("");
  const [tests, setTests] = useState([]);
  const [selected, setSelected] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const attempt = useRef(null);
  const load = useCallback(() => Promise.all([request(clinicPath + "/labs"), request(ordersPath)]), [clinicPath, ordersPath]);

  useEffect(() => {
    if (!API || !clinicId || !patientId) return;
    let live = true;
    load().then(([nextLabs, nextOrders]) => {
      if (live) { setLabs(nextLabs); setOrders(nextOrders); }
    }).catch(e => { if (live) setFeedback({ error: true, text: e.message }); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [load, clinicId, patientId]);

  useEffect(() => {
    if (!API || !labId) return;
    let live = true;
    request(clinicPath + "/labs/" + encodeURIComponent(labId) + "/tests")
      .then(items => { if (live) setTests(items); })
      .catch(e => { if (live) setFeedback({ error: true, text: e.message }); });
    return () => { live = false; };
  }, [labId, clinicPath]);

  if (!API || !clinicId || !patientId) return null;

  async function refresh() {
    setBusy(true); setFeedback(null);
    try {
      const [nextLabs, nextOrders] = await load();
      setLabs(nextLabs); setOrders(nextOrders);
    } catch (e) { setFeedback({ error: true, text: e.message }); }
    finally { setBusy(false); }
  }

  async function submit(event) {
    event.preventDefault();
    if (!labId || !selected.length || busy) return;
    setBusy(true); setFeedback(null);
    try {
      const signature = JSON.stringify([labId, [...selected].sort()]);
      if (attempt.current?.signature !== signature) attempt.current = { signature, id: crypto.randomUUID() };
      const created = await request(ordersPath, { labId, testIds: selected, requestId: attempt.current.id });
      setOrders(previous => [created, ...previous.filter(row => row.id !== created.id)].slice(0, 50));
      setSelected([]);
      attempt.current = null;
      setFeedback({ error: false, text: "تم إرسال الطلب إلى المعمل." });
    } catch (e) { setFeedback({ error: true, text: e.message }); }
    finally { setBusy(false); }
  }

  return <section className="lab-orders-panel" dir="rtl" aria-label="طلبات معامل التحاليل">
    <div className="lab-orders-heading"><h3>طلبات معامل التحاليل</h3>
      <button type="button" disabled={loading || busy} onClick={refresh}>تحديث النتائج</button></div>
    {feedback && <p role={feedback.error ? "alert" : "status"}>{feedback.text}</p>}
    {loading && <p role="status">جارٍ تحميل المعامل والطلبات…</p>}
    {!loading && !labs.length && !feedback?.error && <p>لا توجد معامل مفعّلة لهذه العيادة.</p>}
    {!!labs.length && <form onSubmit={submit}>
      <label>المعمل<select value={labId} required disabled={busy} onChange={e => {
        setLabId(e.target.value); setSelected([]); setTests([]); setFeedback(null); attempt.current = null;
      }}><option value="">اختر المعمل</option>{labs.map(lab => <option key={lab.id} value={lab.id}>{lab.name}</option>)}</select></label>
      {!!tests.length && <fieldset><legend>التحاليل المطلوبة (حتى ٢٠)</legend>
        {tests.map(test => <label key={test.id}><input type="checkbox" checked={selected.includes(test.id)} disabled={busy || (selected.length >= 20 && !selected.includes(test.id))}
          onChange={e => setSelected(old => e.target.checked ? [...old, test.id] : old.filter(id => id !== test.id))} /> {test.name}</label>)}
      </fieldset>}
      <button type="submit" disabled={busy || !selected.length}>إرسال الطلب للمعمل</button>
    </form>}
    {orders.map(order => <article key={order.labId + ":" + order.id}>
      <strong>{order.labName}</strong> · {labels[order.status]}
      <p>{order.tests.map(test => test.name).join("، ")}</p>
      {order.result && <p className="lab-order-result">{order.result}</p>}
    </article>)}
  </section>;
}
