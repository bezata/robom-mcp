import manrope from "../assets/manrope.txt" with { type: "text" };
import styles from "../assets/review.txt" with { type: "text" };
import type { Profile } from "../config/env.ts";
import type { Plan } from "../domain/plan.ts";

export const clean = (s: string) =>
  s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, (c) =>
    c === "\n" ? c : `\\u{${c.codePointAt(0)?.toString(16)}}`,
  );
const esc = (x: unknown) =>
  clean(String(x ?? ""))
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (path: string) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const receipt = icon(
  "M5 21V3l2.3 1.5L9.7 3 12 4.5 14.3 3l2.4 1.5L19 3v18l-2.3-1.5-2.4 1.5-2.3-1.5L9.7 21l-2.4-1.5L5 21Zm4-12h6m-6 4h4",
);
const company = icon("M3 21h18M5 21V4l10-2v19m0-13 5 2v11M9 7h2m-2 4h2m-2 4h2");
const info = icon("M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.2");
const check = icon("m5 12 4 4L19 6");
const down = icon("m6 9 6 6 6-6");
const link = icon("M7 17 17 7M7 7h10v10");
export function page(inner: string, env?: Profile["environment"]) {
  const badge = env
    ? `<span class="pill ${env === "production" ? "live" : ""}">${env === "production" ? "Canlı ortam" : "Test ortamı"}</span>`
    : "";
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Robom MCP · İşlem onayı</title><style>${manrope}${styles}</style></head>
 <body><div class="shell"><header><div class="brand"><span class="mark">${receipt}</span><span>Robom <em>MCP</em></span></div>${badge}</header>
 <main>${inner}</main>
 <footer><a href="https://github.com/bezata" rel="noopener noreferrer" target="_blank">@bezata ${link}</a></footer></div></body></html>`;
}
export function unlockForm(invalid = false, offerShared = false) {
  return page(`<h1>İşlemi incele</h1>
 <p>İşlem ayrıntılarını görmek için kurulumda belirlediğin yerel parolayı gir. ${offerShared ? "Sonraki adımda tek seferlik onay veya 24 saatlik ortak oturum seçebilirsin." : "Onayını bir sonraki adımda vereceksin."}</p>
 ${invalid ? '<p class="danger" role="alert">Parola doğrulanamadı. Yeniden dene.</p>' : ""}
 <form method="post" autocomplete="off"><label>Onay parolası<input type="password" name="pass" required maxlength="256" autofocus autocomplete="off"></label><button>Devam et ${link}</button></form>`);
}
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const row = (key: string, value: unknown) =>
  `<div class="row"><span>${esc(key)}</span><b>${esc(value)}</b></div>`;
export function sharedForm(profile: Profile, hours: number, nonce: string) {
  const live = profile.environment === "production";
  return page(
    `<div class="danger-heading">${info} Ortak erişim</div>
 <h1>${hours} saatlik oturum aç</h1>
 <p>Bu bilgisayarda aynı kullanıcı hesabına bağlı tüm yerel Robom MCP istemcileri ve yeni sohbetler bu oturumu paylaşır.</p>
 <section class="receipt inside">${row("Firma etiketi", profile.company)}${row("Ortam", live ? "Canlı · production" : "Test · sandbox")}${row("Süre", `${hours} saat`)}</section>
 <div class="warning-block"><strong>Fatura resmileştirme, gelen faturayı kabul veya ret</strong> için her seferinde parola ve onay istenir. Diğer işlemler otomatik çalışır. Buna fatura iptali, kayıt silme, ödeme ve tahsilat da dahildir. ${live ? "Canlı hesaptaki kayıtlar değişebilir." : ""}</div>
 <p>Sohbeti kapatsan da süre devam eder. Erken kapatmak için “Robom ortak oturumunu kapat” yaz.</p>
 <form method="post"><input type="hidden" name="nonce" value="${esc(nonce)}">
 <label class="risk"><input type="checkbox" name="risk" value="accepted" required><span>${hours} saat boyunca diğer işlemlerin parola ve yeni onay olmadan çalışmasını kabul ediyorum.</span></label>
 <div class="actions"><button name="decision" value="deny" formnovalidate>Vazgeç</button>
 <button class="enable" name="decision" value="allow">Oturumu aç</button></div></form>`,
    profile.environment,
  );
}
function sessionOffer(live: boolean, nonce: string) {
  return `<form class="session" method="post" autocomplete="off">
   <input type="hidden" name="nonce" value="${esc(nonce)}">
   <h2>24 saatlik ortak oturum</h2>
   <p>Aynı bilgisayar ve kullanıcı hesabındaki tüm yerel Robom sohbetleri bu oturumu paylaşır. Kapatmak için “Robom oturumunu kapat” yaz.</p>
   <div class="warning-block"><strong>Yalnızca resmileştirme ve gelen faturayı kabul veya ret için tekrar onay istenir.</strong>İptal, silme, ödeme ve tahsilat dahil diğer işlemler parolasız çalışır.${live ? " Canlı hesaptaki kayıtlar değişebilir." : ""}</div>
   <label class="risk"><input type="checkbox" name="risk" value="accepted" required><span>Diğer işlemlerin 24 saat boyunca otomatik onaylanmasını kabul ediyorum.</span></label>
   <button name="decision" value="shared">Oturumu aç ve işlemi onayla</button>
  </form>`;
}
export function sharedStarted(profile: Profile, expiresAt: string, inline = false) {
  return page(
    `<h1>Ortak oturum açık</h1>
 ${inline ? "<p>İşlem için onayın alındı. Sonucu sohbetten kontrol et.</p>" : ""}
 <section class="receipt inside">${row("Firma etiketi", profile.company)}${row("Bitiş", new Date(expiresAt).toLocaleString("tr-TR", { timeZoneName: "short" }))}</section>
 <p>Resmileştirme ve gelen fatura kararlarında tekrar onay istenir. Tüm istemcilerde kapatmak için <code>session.stop</code> kullan.</p>`,
    profile.environment,
  );
}
export function dangerousForm(profile: Profile, minutes: number, nonce: string, task?: string) {
  const live = profile.environment === "production";
  return page(
    `<div class="danger-heading">${info} Yüksek risk</div>
    <h1>Dangerous Mode</h1>
    <p>Bu süre boyunca bu MCP sürecini kullanan tüm sohbetlerde, her işlem otomatik onaylanır.</p>
    <section class="receipt inside">${row("Firma etiketi", profile.company)}${row("Ortam", live ? "Canlı · production" : "Test · sandbox")}${row("Süre", `${minutes} dakika`)}</section>
    ${task ? `<div class="task"><small>İstenen görev</small><p>${esc(task)}</p><p>Görev açıklaması araç yetkilerini sınırlamaz.</p></div>` : ""}
    <div class="warning-block"><strong>${live ? "Gerçek fatura kesilebilir." : "Test kayıtların değişebilir."}</strong>
    ${live ? "GİB’e bildirim yapılabilir ve kontör harcanabilir." : ""} Fatura iptali, kayıt silme, ödeme ve tahsilat işlemleri için tekrar onay istenmez. Veriler istemciyle paylaşılabilir.</div>
    <p>Süre dolmadan kapatmak için aynı sohbette “Dangerous Mode’u durdur” yaz. Kapatmak gönderilmiş işlemleri geri almaz.</p>
    <form method="post">
    <input type="hidden" name="nonce" value="${esc(nonce)}">
    <label class="risk"><input type="checkbox" name="risk" value="accepted" required><span>${live ? "Canlı ortamda" : "Test ortamında"} ${minutes} dakika boyunca tüm işlemlere otomatik onay veriyorum.</span></label>
    <div class="actions"><button name="decision" value="deny" formnovalidate>Vazgeç</button>
    <button class="enable" name="decision" value="allow">${minutes} dakika aç</button></div>
    </form>`,
    profile.environment,
  );
}
export function dangerousStarted(profile: Profile, expiresAt: string) {
  const time = new Date(expiresAt).toLocaleTimeString("tr-TR", { hour12: false, timeZoneName: "short" });
  return page(
    `<div class="danger-heading">${info} Otomatik onay</div><h1>Dangerous Mode başladı</h1>
   <section class="receipt inside">${row("Firma etiketi", profile.company)}${row("Bitiş", time)}</section>
   <p>Bu sekmeyi kapatmak oturumu durdurmaz. Erken kapatmak için aynı sohbette “Dangerous Mode’u durdur” yaz veya <code>session.stopDangerous</code> çağır.</p>`,
    profile.environment,
  );
}
const date = (d: unknown) =>
  String(d ?? "")
    .split("-")
    .reverse()
    .join(".");
function invoiceSummary(preview: string, id: string) {
  const v = obj(JSON.parse(preview)),
    totals = obj(v.totals);
  const currency = v.currency === "TRY" ? "₺" : String(v.currency ?? "");
  const money = (amount: unknown) => {
    const match = String(amount).match(/^(-?\d+)(?:\.(\d{1,6}))?$/);
    if (!match) return String(amount ?? "—");
    const whole = BigInt(match[1] ?? 0).toLocaleString("tr-TR");
    return `${whole},${(match[2] ?? "").padEnd(2, "0")} ${currency}`;
  };
  const types: Record<string, string> = {
    e_archive: "e-Arşiv",
    e_archive_internet: "İnternet e-Arşiv",
    e_invoice_basic: "Temel e-Fatura",
    e_invoice_commercial: "Ticari e-Fatura",
    e_smm: "e-SMM",
  };
  const customer = obj(v.customer);
  const lines = Array.isArray(v.lines) ? v.lines.map(obj) : [];
  const discounted = Number(totals.line_discount) > 0 || Number(totals.invoice_discount) > 0;
  const items = lines
    .map(
      (l) =>
        `<div class="pair item"><b>${esc(l.name ?? obj(l.product).name ?? `Ürün ${l.product_id}`)}</b><span>${esc(String(l.quantity).replace(/\.0+$/, "").replace(".", ","))} × ${esc(money(l.unit_price))}</span></div>`,
    )
    .join("");
  return `<section class="receipt"><div class="inside">
 <small>Alıcı</small><div class="receiver">${esc(customer.name ?? `Cari ${v.customer_id ?? customer.id ?? "—"}`)}</div>
 ${customer.tax_number ? `<div class="meta">VKN / TCKN · ${esc(customer.tax_number)}</div>` : ""}
 <div class="meta">${esc(types[String(v.type)] ?? v.type)} · ${esc(date(v.issue_date))} · Taslak #${esc(id)}</div>
 <div class="items">${items}</div>
 ${discounted ? row("Ara toplam", money(totals.sub_total)) : ""}
 ${Number(totals.line_discount) > 0 ? row("Satır indirimi", money(totals.line_discount)) : ""}
 ${Number(totals.invoice_discount) > 0 ? row("Fatura indirimi", money(totals.invoice_discount)) : ""}
 ${row(discounted ? "KDV matrahı" : "Ara toplam", money(totals.gross_total))}${row("KDV", money(totals.vat))}
 ${Number(totals.reverse_charge) > 0 ? row("Tevkifat", money(totals.reverse_charge)) : ""}
 ${Number(totals.wht) > 0 ? row("Stopaj", money(totals.wht)) : ""}
 </div><div class="row total"><span>Genel toplam</span><b>${esc(money(totals.total))}</b></div></section>`;
}
function warning(p: Plan, live: boolean) {
  switch (p.name) {
    case "sales.issue":
      return live
        ? "GİB’e gerçek fatura gönderilir ve kontör harcanabilir. Panelde değişiklik yaptıysan taslağı yeniden oku."
        : "Bu test faturası GİB’e gönderilmez. Panelde değişiklik yaptıysan taslağı yeniden oku.";
    case "sales.createDraft":
      return "Yalnızca taslak kaydedilir. Cari, ürün, stok veya tahsilat kayıtları etkilenebilir.";
    case "sales.updateDraft":
      return "Taslağın tüm satırları değiştirilecek. Gönderilmeyen satırlar silinir.";
    case "sales.cancel":
      return "İptal geri alınamaz. Kontör harcanabilir.";
    case "payments.delete":
    case "collections.delete":
      return "Bu hareketin diğer faturalardaki payları da silinebilir.";
    case "incoming.confirm":
      return "Kabul veya ret kararı geri alınamaz.";
    case "incoming.moveToExpenses":
      return "Taşıma işlemi cari bakiyeyi ve stokları değiştirebilir.";
    default:
      return p.pdf
        ? "PDF, aşağıdaki konuma kaydedilecek."
        : p.operation === "read"
          ? "Bu sorgunun sonucu MCP istemcinle paylaşılacak."
          : "Bu işlem hesap kayıtlarını değiştirebilir.";
  }
}
function agentPermission(live: boolean) {
  const options = Array.from(
    { length: 15 },
    (_, i) => `<option value="${i + 1}"${i === 2 ? " selected" : ""}>${i + 1} dk</option>`,
  ).join("");
  return `<details class="delegate"><summary>Ajan izni · İsteğe bağlı ${down}</summary>
    <div class="warning-block"><strong>Dangerous Mode · Yüksek risk</strong>
    İlk işlem başarılı olursa bu süreci kullanan herhangi bir sohbet, 15 dakika içinde bir sonraki çağrıda otomatik onayı başlatabilir.
    ${live ? "Canlıda gerçek fatura kesilebilir ve GİB’e bildirim yapılabilir." : "Test verileri değişebilir."} İptal, silme ve ödeme dahil tüm işlemler için geçerlidir.</div>
    <label class="limit">En uzun oturum<select name="maxMinutes">${options}</select></label>
    <label class="risk"><input type="checkbox" name="delegate" value="once" autocomplete="off"><span>Ajana tek kullanımlık izin ver</span></label>
  </details>`;
}
export function reviewForm(
  p: Plan,
  profile: Profile,
  preview: string | undefined,
  nonce: string,
  allowDelegate = true,
  offerShared = false,
) {
  const live = profile.environment === "production";
  const raw = [
    p.name,
    `${p.method} ${p.target}`,
    p.params === "{}" ? "" : p.params,
    p.body,
    p.pdf,
    preview,
  ]
    .filter(Boolean)
    .join("\n");
  const title = preview ? "Faturayı resmileştir" : p.title;
  const general =
    !preview && p.name === "incoming.confirm"
      ? row("Karar", obj(JSON.parse(p.body ?? "{}")).action === "accepted" ? "Kabul" : "Ret")
      : "";
  return page(
    `<h1>${esc(title)}</h1><div class="provider">${company} ${esc(profile.company)}</div>
 ${preview ? invoiceSummary(preview, p.id) : `<section class="receipt inside">${row("İşlem", p.operation === "read" ? "Okuma" : "Yazma")}${p.id ? row("Kayıt numarası", p.id) : ""}${general}${row("Araç", p.name)}</section>`}
 <div class="notice ${live && p.operation === "write" ? "danger" : ""}">${info}<span>${esc(warning(p, live))}</span></div>
 <details ${!preview && (p.body || p.params !== "{}" || p.pdf) ? "open" : ""}><summary>İşlem ayrıntıları ${down}</summary><pre>${esc(raw)}</pre></details>
 ${offerShared ? sessionOffer(live, nonce) : ""}
 <form method="post" autocomplete="off"><input type="hidden" name="nonce" value="${esc(nonce)}">
 ${allowDelegate ? agentPermission(live) : ""}
 <div class="actions">
 <button type="submit" name="decision" value="deny">Reddet</button>
 <button type="submit" name="decision" value="allow">${check}<span class="single">Bir kez onayla</span><span class="delegated">Onayla ve izin ver</span></button></div></form>`,
    profile.environment,
  );
}
