"use client";

export const emptyAddress = { name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", isDefault: false };

const STATES = ["Andhra Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu & Kashmir", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal"];

export function AddressForm({ value, onChange }) {
  const set = (k) => (e) => {
    let v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    if (k === "phone" || k === "pincode") v = v.replace(/\D/g, "");
    onChange({ ...value, [k]: v });
  };
  const f = (k, label, props = {}) => (
    <div className="field">
      <label className="label" htmlFor={`addr-${k}`}>{label}</label>
      <input id={`addr-${k}`} className="input" value={value[k] || ""} onChange={set(k)} {...props} />
    </div>
  );
  return (
    <div className="form-grid">
      {f("name", "Recipient name *", { maxLength: 80, autoComplete: "name" })}
      {f("phone", "Mobile number *", { maxLength: 10, inputMode: "numeric", autoComplete: "tel" })}
      <div style={{ gridColumn: "1 / -1" }}>{f("line1", "House no., street *", { maxLength: 200, autoComplete: "address-line1" })}</div>
      <div style={{ gridColumn: "1 / -1" }}>{f("line2", "Area / landmark", { maxLength: 200, autoComplete: "address-line2" })}</div>
      {f("city", "City *", { maxLength: 80, autoComplete: "address-level2" })}
      <div className="field">
        <label className="label" htmlFor="addr-state">State *</label>
        <select id="addr-state" className="select" value={value.state || ""} onChange={set("state")}>
          <option value="">Select state</option>
          {STATES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {f("pincode", "Pincode *", { maxLength: 6, inputMode: "numeric", autoComplete: "postal-code" })}
    </div>
  );
}
