import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Container from "../components/layout/Container";
import Alert from "../components/ui/Alert";
import Input from "../components/ui/Input";
import Select from "../components/ui/Select";
import PasswordInput from "../components/ui/PasswordInput";
import Button from "../components/ui/Button";
import { useAuth } from "../hooks/useAuth";
import {
  BUSINESS_TYPE_OPTIONS,
  CALENDAR_MODE_OPTIONS,
  CURRENCY_OPTIONS,
  DESIGNATION_OPTIONS,
  ENTITY_STRUCTURE_OPTIONS,
  NEPAL_PROVINCES,
  PROVINCE_DISTRICTS,
  validateRegisterStep1,
  validateRegisterStep2,
  validateRegisterStep3,
  validateRegisterStep4,
} from "../utils/validators";

const STEPS = [
  { id: 1, title: "Business Details", subtitle: "Tell us about your company or shop" },
  { id: 2, title: "Owner & Contact Info", subtitle: "Owner identity and primary contact details" },
  { id: 3, title: "VAT / PAN & Tax Setup", subtitle: "Configure PAN / VAT and IRD CBMS billing" },
  { id: 4, title: "Preferences & Khata", subtitle: "Finalize POS preferences, Khata defaults, and launch" },
];

const BS_MONTHS = [
  "Baisakh", "Jestha", "Ashadh", "Shrawan", "Bhadra", "Ashwin",
  "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra",
];

const DRAFT_KEY = "bizora_register_draft";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(() => {
    const saved = localStorage.getItem(DRAFT_KEY);
    if (saved) {
      try {
        return { ...JSON.parse(saved), password: "", confirmPassword: "" };
      } catch {
        // ignore invalid draft
      }
    }
    return {
      businessName: "",
      tradeName: "",
      entityStructure: "",
      businessType: "",
      dateCalendar: "B.S.",
      estYear: "",
      estMonth: "",
      estDay: "",
      province: "Bagmati Province",
      district: "Kathmandu",
      municipality: "",
      landlinePhone: "",
      name: "",
      designation: "Proprietor / Owner",
      phone: "",
      email: "",
      citizenshipNo: "",
      alternatePhone: "",
      password: "",
      confirmPassword: "",
      taxMode: "vat",
      vatNumber: "",
      fiscalYearStart: "Shrawan 1, 2081 B.S.",
      invoicePrefix: "INV-2081/82-",
      startingSequence: "1",
      branchName: "Kathmandu (Main)",
      posRegisterLabel: "Register #01 (Main Counter)",
      currency: "Nepalese Rupee (NPR)",
      calendarMode: "Bikram Sambat (B.S.) + A.D.",
      openingCashDrawer: "25000",
      defaultKhataLimit: "50000",
      enableFonepay: true,
      enableLowStockAlerts: true,
      acceptedTerms: false,
    };
  });

  const [errors, setErrors] = useState({});
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [serverError, setServerError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  function handleAvatarChoose(e) {
    const chosen = e.target.files?.[0];
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    if (!chosen) {
      setAvatarFile(null);
      setAvatarPreview("");
      return;
    }
    setAvatarFile(chosen);
    setAvatarPreview(URL.createObjectURL(chosen));
  }

  function handleChange(e) {
    const { name, type, value, checked } = e.target;
    const nextValue = type === "checkbox" ? checked : value;

    setForm((prev) => {
      const updated = { ...prev, [name]: nextValue };
      if (name === "province") {
        updated.district = PROVINCE_DISTRICTS[value]?.[0] || "";
      }
      return updated;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function handleSaveDraft() {
    const safeDraft = { ...form, password: "", confirmPassword: "" };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(safeDraft));
    setNotice("Onboarding draft saved locally on this device.");
  }

  function handleNextStep() {
    setNotice("");
    setServerError("");
    const validator =
      step === 1
        ? validateRegisterStep1
        : step === 2
          ? validateRegisterStep2
          : validateRegisterStep3;

    const nextErrors = validator(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setStep((prev) => Math.min(4, prev + 1));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setNotice("");
    setServerError("");

    const nextErrors = validateRegisterStep4(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const establishedDate = [form.estYear, form.estMonth, form.estDay]
      .filter(Boolean)
      .join(" ");

    const payload = new FormData();
    payload.append("name", form.name.trim());
    payload.append("businessName", form.businessName.trim());
    if (form.tradeName.trim()) payload.append("tradeName", form.tradeName.trim());
    payload.append("entityStructure", form.entityStructure);
    payload.append("businessType", form.businessType);
    if (establishedDate) {
      payload.append("establishedDate", `${establishedDate} (${form.dateCalendar})`);
    }
    payload.append("province", form.province);
    payload.append("district", form.district);
    payload.append("municipality", form.municipality.trim());
    payload.append("taxMode", form.taxMode);
    payload.append("vatNumber", form.vatNumber.trim());
    payload.append("fiscalYearStart", form.fiscalYearStart.trim());
    payload.append("invoicePrefix", form.invoicePrefix.trim());
    payload.append("startingSequence", String(form.startingSequence || 1));
    payload.append("branchName", form.branchName.trim());
    payload.append("branchLocation", `${form.municipality.trim()}, ${form.district}`);
    payload.append("posRegisterLabel", form.posRegisterLabel.trim());
    payload.append("currency", form.currency);
    payload.append("calendarMode", form.calendarMode);
    payload.append("openingCashDrawer", String(form.openingCashDrawer || 0));
    payload.append("defaultKhataLimit", String(form.defaultKhataLimit || 0));
    payload.append("enableFonepay", String(form.enableFonepay));
    payload.append("enableLowStockAlerts", String(form.enableLowStockAlerts));
    payload.append("designation", form.designation);
    if (form.citizenshipNo.trim()) {
      payload.append("citizenshipNo", form.citizenshipNo.trim());
    }
    if (form.alternatePhone.trim()) {
      payload.append("alternatePhone", form.alternatePhone.trim());
    }
    payload.append("email", form.email.trim());
    payload.append("phone", form.phone.trim());
    payload.append("password", form.password);
    payload.append("confirmPassword", form.confirmPassword);
    payload.append("acceptedTerms", String(form.acceptedTerms));
    if (avatarFile) {
      payload.append("avatar", avatarFile);
    }

    setSubmitting(true);
    try {
      await register(payload);
      localStorage.removeItem(DRAFT_KEY);
      navigate("/login", { state: { registered: true } });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  const currentStep = STEPS[step - 1];
  const districtOptions = PROVINCE_DISTRICTS[form.province] || [];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-8 sm:py-10">
      <Container>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <span className="text-brand-600">New Entity Setup</span>
          <span className="text-slate-400">Fiscal Year 2081/82 B.S.</span>
        </div>

        <div className="mt-2 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Register Your Business on BIZORA
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Step {step} of 4: {currentStep.subtitle}
            </p>
          </div>
          <p className="text-sm text-slate-600">
            Already registered?{" "}
            <Link
              to="/login"
              className="font-semibold text-brand-600 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => {
            const isCompleted = item.id < step;
            const isActive = item.id === step;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id < step) setStep(item.id);
                }}
                className={`flex items-center gap-3 rounded-xl border bg-white p-3.5 text-left transition-colors ${
                  isActive
                    ? "border-brand-600 ring-2 ring-brand-100"
                    : isCompleted
                      ? "border-emerald-200 hover:border-emerald-300"
                      : "border-slate-200 opacity-80"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isActive
                      ? "bg-brand-600 text-white"
                      : isCompleted
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {isCompleted ? "✓" : item.id}
                </span>
                <div>
                  <p
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      isActive
                        ? "text-brand-600"
                        : isCompleted
                          ? "text-emerald-700"
                          : "text-slate-400"
                    }`}
                  >
                    STEP {item.id} &bull;{" "}
                    {isActive
                      ? "IN PROGRESS"
                      : isCompleted
                        ? "COMPLETED"
                        : "UPCOMING"}
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {item.title}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
            >
              {notice && (
                <div className="mb-4">
                  <Alert type="success">{notice}</Alert>
                </div>
              )}
              {serverError && (
                <div className="mb-4">
                  <Alert>{serverError}</Alert>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        Business Identity &amp; Structure
                      </h2>
                      <p className="text-xs text-slate-500">
                        Please provide exact registration credentials as
                        recorded in OCR or local municipality office.
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-red-500">
                      * Required fields
                    </span>
                  </div>

                  <div>
                    <Input
                      id="businessName"
                      name="businessName"
                      label="Business Legal Name *"
                      placeholder="e.g. Kathmandu Traders & Suppliers Pvt. Ltd."
                      value={form.businessName}
                      onChange={handleChange}
                      error={errors.businessName}
                    />
                    <p className="mt-1 text-xs text-slate-500">
                      Must match your registration certificate or PAN letterhead
                      exactly.
                    </p>
                  </div>

                  <Input
                    id="tradeName"
                    name="tradeName"
                    label="Trade / Brand Name (Optional)"
                    placeholder="Leave blank if identical to legal entity name (e.g. KT Store)"
                    value={form.tradeName}
                    onChange={handleChange}
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Select
                      id="entityStructure"
                      name="entityStructure"
                      label="Business Entity Structure *"
                      placeholder="Select registered type"
                      options={ENTITY_STRUCTURE_OPTIONS}
                      value={form.entityStructure}
                      onChange={handleChange}
                      error={errors.entityStructure}
                    />
                    <Select
                      id="businessType"
                      name="businessType"
                      label="Industry / Sector *"
                      placeholder="Select business category"
                      options={BUSINESS_TYPE_OPTIONS}
                      value={form.businessType}
                      onChange={handleChange}
                      error={errors.businessType}
                    />
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        Date of Business Establishment
                      </span>
                      <div className="flex items-center gap-4 text-xs text-slate-700">
                        <label className="flex items-center gap-1.5">
                          <input
                            type="radio"
                            name="dateCalendar"
                            value="B.S."
                            checked={form.dateCalendar === "B.S."}
                            onChange={handleChange}
                            className="accent-brand-600"
                          />
                          Bikram Sambat (B.S.)
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input
                            type="radio"
                            name="dateCalendar"
                            value="A.D."
                            checked={form.dateCalendar === "A.D."}
                            onChange={handleChange}
                            className="accent-brand-600"
                          />
                          A.D. (Gregorian)
                        </label>
                      </div>
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <input
                        name="estYear"
                        placeholder="YYYY (e.g. 2078)"
                        value={form.estYear}
                        onChange={handleChange}
                        className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600"
                      />
                      <select
                        name="estMonth"
                        value={form.estMonth}
                        onChange={handleChange}
                        className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600"
                      >
                        <option value="">Month</option>
                        {BS_MONTHS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <input
                        name="estDay"
                        placeholder="Day (1-32)"
                        value={form.estDay}
                        onChange={handleChange}
                        className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Select
                      id="province"
                      name="province"
                      label="Registered Province *"
                      options={NEPAL_PROVINCES}
                      value={form.province}
                      onChange={handleChange}
                      error={errors.province}
                    />
                    <Select
                      id="district"
                      name="district"
                      label="District *"
                      options={districtOptions}
                      value={form.district}
                      onChange={handleChange}
                      error={errors.district}
                    />
                    <Input
                      id="municipality"
                      name="municipality"
                      label="Municipality / Local Ward *"
                      placeholder="e.g. Ward No. 3, New Road, KMC"
                      value={form.municipality}
                      onChange={handleChange}
                      error={errors.municipality}
                    />
                    <Input
                      id="landlinePhone"
                      name="landlinePhone"
                      label="Business Phone / Landline (Optional)"
                      placeholder="01-4XXXXXX or 98XXXXXXXX"
                      value={form.landlinePhone}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSaveDraft}
                    >
                      Save Draft
                    </Button>
                    <Button type="button" onClick={handleNextStep}>
                      Continue to Step 2: Owner Details &rarr;
                    </Button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        Owner &amp; Authorized Signatory
                      </h2>
                      <p className="text-xs text-slate-500">
                        This account will have full Owner permissions across all
                        branches and IRD filings.
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-red-500">
                      * Required fields
                    </span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      id="name"
                      name="name"
                      label="Owner Full Name *"
                      placeholder="e.g. Aarav Sharma"
                      value={form.name}
                      onChange={handleChange}
                      error={errors.name}
                    />
                    <Select
                      id="designation"
                      name="designation"
                      label="Designation / Role *"
                      options={DESIGNATION_OPTIONS}
                      value={form.designation}
                      onChange={handleChange}
                    />
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      label="Primary Mobile Number (+977) *"
                      placeholder="9801234567"
                      value={form.phone}
                      onChange={handleChange}
                      error={errors.phone}
                    />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      label="Owner Email Address *"
                      placeholder="aarav@abcbusiness.com.np"
                      value={form.email}
                      onChange={handleChange}
                      error={errors.email}
                    />
                    <Input
                      id="citizenshipNo"
                      name="citizenshipNo"
                      label="Citizenship / National ID No."
                      placeholder="e.g. 27-01-74-09218"
                      value={form.citizenshipNo}
                      onChange={handleChange}
                    />
                    <Input
                      id="alternatePhone"
                      name="alternatePhone"
                      label="Alternate Phone (Optional)"
                      placeholder="9841XXXXXX"
                      value={form.alternatePhone}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      {avatarPreview ? (
                        <img
                          src={avatarPreview}
                          alt="Admin profile preview"
                          className="h-12 w-12 rounded-full object-cover ring-2 ring-brand-600"
                        />
                      ) : (
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                          {(form.name || "OW")[0]?.toUpperCase()}
                        </span>
                      )}
                      <div>
                        <p className="text-xs font-semibold text-slate-800">
                          Admin / Owner Profile Picture{" "}
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                            Optional
                          </span>
                        </p>
                        <p className="text-xs text-slate-500">
                          JPG, PNG, or WebP up to 2 MB (you can skip this as Admin).
                        </p>
                      </div>
                    </div>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarChoose}
                      className="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-600 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-700"
                    />
                  </div>

                  <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                    <PasswordInput
                      id="password"
                      name="password"
                      label="Create Account Password *"
                      placeholder="Minimum 8 characters"
                      value={form.password}
                      onChange={handleChange}
                      error={errors.password}
                    />
                    <PasswordInput
                      id="confirmPassword"
                      name="confirmPassword"
                      label="Confirm Password *"
                      placeholder="Re-enter password"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      error={errors.confirmPassword}
                    />
                  </div>

                  <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStep(1)}
                    >
                      &larr; Back to Step 1
                    </Button>
                    <Button type="button" onClick={handleNextStep}>
                      Continue to Step 3: VAT / PAN Setup &rarr;
                    </Button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        Tax Registration &amp; IRD CBMS
                      </h2>
                      <p className="text-xs text-slate-500">
                        Configure your 9-digit PAN/VAT number and automatic CBMS
                        invoice reporting.
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-red-500">
                      * Required fields
                    </span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label
                      className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                        form.taxMode === "vat"
                          ? "border-brand-600 bg-brand-50/40"
                          : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="taxMode"
                          value="vat"
                          checked={form.taxMode === "vat"}
                          onChange={handleChange}
                          className="mt-1 accent-brand-600"
                        />
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            VAT Registered (13%)
                          </p>
                          <p className="text-xs text-slate-600">
                            Issues official Nepal IRD Tax Invoices
                          </p>
                        </div>
                      </div>
                    </label>

                    <label
                      className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                        form.taxMode === "pan"
                          ? "border-brand-600 bg-brand-50/40"
                          : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="taxMode"
                          value="pan"
                          checked={form.taxMode === "pan"}
                          onChange={handleChange}
                          className="mt-1 accent-brand-600"
                        />
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            PAN Only (Non-VAT)
                          </p>
                          <p className="text-xs text-slate-600">
                            Issues abbreviated retail bills
                          </p>
                        </div>
                      </div>
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      id="vatNumber"
                      name="vatNumber"
                      label="9-Digit PAN / VAT Number *"
                      placeholder="e.g. 604829103"
                      value={form.vatNumber}
                      onChange={handleChange}
                      error={errors.vatNumber}
                    />
                    <Input
                      id="fiscalYearStart"
                      name="fiscalYearStart"
                      label="Fiscal Year Start"
                      value={form.fiscalYearStart}
                      onChange={handleChange}
                    />
                    <Input
                      id="invoicePrefix"
                      name="invoicePrefix"
                      label="Invoice Number Prefix"
                      value={form.invoicePrefix}
                      onChange={handleChange}
                    />
                    <Input
                      id="startingSequence"
                      name="startingSequence"
                      type="number"
                      min="1"
                      label="Starting Sequence"
                      value={form.startingSequence}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStep(2)}
                    >
                      &larr; Back to Step 2
                    </Button>
                    <Button type="button" onClick={handleNextStep}>
                      Continue to Step 4: Preferences &rarr;
                    </Button>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-5">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-lg font-bold text-slate-900">
                      Workspace &amp; Khata Preferences
                    </h2>
                    <p className="text-xs text-slate-500">
                      Set your default POS counter, currency display, and
                      customer credit rules.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      id="branchName"
                      name="branchName"
                      label="Primary Branch Name *"
                      value={form.branchName}
                      onChange={handleChange}
                      error={errors.branchName}
                    />
                    <Input
                      id="posRegisterLabel"
                      name="posRegisterLabel"
                      label="POS Register Label"
                      value={form.posRegisterLabel}
                      onChange={handleChange}
                    />
                    <Select
                      id="currency"
                      name="currency"
                      label="Currency Format"
                      options={CURRENCY_OPTIONS}
                      value={form.currency}
                      onChange={handleChange}
                    />
                    <Select
                      id="calendarMode"
                      name="calendarMode"
                      label="Calendar Mode"
                      options={CALENDAR_MODE_OPTIONS}
                      value={form.calendarMode}
                      onChange={handleChange}
                    />
                    <Input
                      id="openingCashDrawer"
                      name="openingCashDrawer"
                      type="number"
                      min="0"
                      label="Opening Cash Drawer (NPR)"
                      value={form.openingCashDrawer}
                      onChange={handleChange}
                    />
                    <Input
                      id="defaultKhataLimit"
                      name="defaultKhataLimit"
                      type="number"
                      min="0"
                      label="Default Customer Khata Limit (NPR)"
                      value={form.defaultKhataLimit}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-700">
                    <label className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        name="enableFonepay"
                        checked={form.enableFonepay}
                        onChange={handleChange}
                        className="h-4 w-4 accent-brand-600"
                      />
                      <span>
                        Enable Fonepay QR &amp; Card terminal prompts at POS
                        checkout
                      </span>
                    </label>
                    <label className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        name="enableLowStockAlerts"
                        checked={form.enableLowStockAlerts}
                        onChange={handleChange}
                        className="h-4 w-4 accent-brand-600"
                      />
                      <span>
                        Send low-stock alerts when SKU quantity drops below
                        reorder threshold
                      </span>
                    </label>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="flex items-start gap-2.5 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        id="acceptedTerms"
                        name="acceptedTerms"
                        checked={form.acceptedTerms}
                        onChange={handleChange}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
                      />
                      <span>
                        I agree to the{" "}
                        <Link
                          to="/terms"
                          className="font-semibold text-brand-600 hover:underline"
                        >
                          Terms and Conditions
                        </Link>
                        .
                      </span>
                    </label>
                    {errors.acceptedTerms && (
                      <p className="text-sm text-red-600">
                        {errors.acceptedTerms}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStep(3)}
                    >
                      &larr; Back to Step 3
                    </Button>
                    <Button type="submit" disabled={submitting}>
                      {submitting
                        ? "Creating Business Workspace..."
                        : "Complete Setup & Go to Dashboard"}
                    </Button>
                  </div>
                </div>
              )}
            </form>
          </div>

          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              {step === 1 && (
                <>
                  <h3 className="text-base font-bold text-slate-900">
                    Why we need this info
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    In accordance with Nepal&apos;s{" "}
                    <strong>Inland Revenue Department (IRD)</strong> and the{" "}
                    <strong>Office of Company Registrar (OCR)</strong>, BIZORA
                    integrates with standardized VAT e-billing workflows.
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-600">
                    <li>
                      ✓ Automated generation of IRD-compliant Sales and Purchase
                      Khatas
                    </li>
                    <li>
                      ✓ Prevents duplicate PAN registrations across wholesale
                      networks
                    </li>
                    <li>
                      ✓ Authenticates fiscal printing permissions on POS
                      terminals
                    </li>
                  </ul>
                </>
              )}

              {step === 2 && (
                <>
                  <h3 className="text-base font-bold text-slate-900">
                    Owner Security
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    Your mobile number supports quick sign-in, void-invoice
                    approvals, and daily closing cash summaries.
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-600">
                    <li>✓ Supports 10-digit Nepali NTC &amp; Ncell numbers</li>
                    <li>
                      ✓ Invite accountants and sales staff after setup completes
                    </li>
                  </ul>
                </>
              )}

              {step === 3 && (
                <>
                  <h3 className="text-base font-bold text-slate-900">
                    IRD Section 51 Compliance
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    BIZORA formats every tax invoice with QR verification, 13%
                    VAT calculation, and immutable audit trails.
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-600">
                    <li>✓ Automatic Sales &amp; Purchase Register exports</li>
                    <li>✓ Supports both VAT-exempt and 13% taxable SKUs</li>
                  </ul>
                </>
              )}

              {step === 4 && (
                <>
                  <h3 className="text-base font-bold text-slate-900">
                    Ready to Launch
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    Once you finish Step 4, your{" "}
                    <strong>{form.businessName || "Bizora Business"}</strong>{" "}
                    workspace will be provisioned with:
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-600">
                    <li>✓ Live POS Counter &amp; IRD Tax Invoicing</li>
                    <li>✓ Multi-branch Inventory &amp; Khata Ledger</li>
                    <li>✓ Automated Profit &amp; Loss and VAT Reports</li>
                  </ul>
                </>
              )}
            </div>

            <div className="rounded-2xl border border-brand-100 bg-brand-50/40 p-6">
              <p className="text-sm font-bold text-slate-900">
                Assisted Account Setup
              </p>
              <p className="text-xs text-slate-600">Free onboarding concierge</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Having trouble classifying your firm structure? Our Kathmandu
                support team is on standby to help you verify tax documentation.
              </p>
              <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold">
                <span className="text-slate-900">+977-1-4261890</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
                  10 AM - 6 PM
                </span>
              </div>
            </div>
          </aside>
        </div>
      </Container>
    </div>
  );
}
