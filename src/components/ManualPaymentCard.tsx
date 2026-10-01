import { Check, Copy, Loader2, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

interface ManualPaymentCardProps {
  method: "vodafone_cash" | "instapay" | "orange_cash" | "etisalat_cash" | "we_pay";
  title: string;
  targetIdentifier: string;
  identifierLabel: string;
  amount: number;
  senderWallet: string;
  setSenderWallet: (val: string) => void;
  reference: string;
  setReference: (val: string) => void;
  receiptUrl: string | null;
  onReceiptUploaded: (url: string) => void;
}

export function ManualPaymentCard({
  method,
  title: _title,
  targetIdentifier,
  identifierLabel,
  amount,
  senderWallet,
  setSenderWallet,
  reference,
  setReference,
  receiptUrl,
  onReceiptUploaded,
}: ManualPaymentCardProps) {
  const { lang } = useI18n();
  const [copied, setCopied] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(receiptUrl);

  const handleCopy = () => {
    navigator.clipboard.writeText(targetIdentifier);
    setCopied(true);
    toast.success(lang === "ar" ? "تم نسخ الرقم إلى الحافظة" : "Copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error(
        lang === "ar"
          ? "حجم الصورة كبير جداً (الحد الأقصى 10 ميجا)"
          : "File is too large (max 10MB)",
      );
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const filePath = `receipts/${fileName}`;

      // Upload to Supabase Storage bucket 'payment-receipts'
      const { data, error } = await supabase.storage
        .from("payment-receipts")
        .upload(filePath, file, { cacheControl: "3600", upsert: false });

      if (error) throw error;

      // Get public or signed URL
      const { data: urlData } = supabase.storage.from("payment-receipts").getPublicUrl(data.path);

      const publicUrl = urlData.publicUrl;
      setPreview(URL.createObjectURL(file));
      onReceiptUploaded(publicUrl);
      toast.success(
        lang === "ar" ? "تم رفع إشعار التحويل بنجاح!" : "Receipt uploaded successfully!",
      );
    } catch (err: any) {
      console.error("[Upload Error]", err);
      toast.error(
        lang === "ar" ? "تعذر رفع الإشعار، يرجى المحاولة مرة أخرى" : "Failed to upload receipt",
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="glass-card specular-glow space-y-4 rounded-3xl p-4 sm:p-5 border border-accent/20">
      {/* Transfer Instructions Banner */}
      <div className="rounded-2xl bg-accent/10 p-3.5 border border-accent/20">
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
          {lang === "ar" ? "تعليمات التحويل" : "Transfer instructions"}
        </p>
        <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs text-muted-foreground">{identifierLabel}</span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="num text-lg font-black tracking-wide text-foreground">
                {targetIdentifier}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="tap flex size-8 items-center justify-center rounded-full bg-accent/20 text-accent hover:bg-accent hover:text-accent-foreground transition-all"
                title="Copy"
              >
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              </button>
            </div>
          </div>

          <div className="border-t sm:border-t-0 sm:border-s border-border/60 pt-2 sm:pt-0 sm:ps-4">
            <span className="text-xs text-muted-foreground">
              {lang === "ar" ? "المبلغ المطلوب تحويله" : "Amount to send"}
            </span>
            <p className="num text-xl font-black text-accent">{formatPrice(amount, lang)}</p>
          </div>
        </div>
      </div>

      {/* Customer Input Fields */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-bold mb-1">
            {method === "instapay"
              ? lang === "ar"
                ? "حسابك على إنستاباي أو اسم المحول"
                : "Your InstaPay Handle / Sender Name"
              : lang === "ar"
                ? "رقم المحفظة المحول منها"
                : "Your Sender Wallet Number"}
            <span className="text-accent ms-1">*</span>
          </label>
          <input
            type="text"
            dir="ltr"
            value={senderWallet}
            onChange={(e) => setSenderWallet(e.target.value)}
            placeholder={method === "instapay" ? "user@instapay" : "01xxxxxxxxx"}
            className="w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-accent/40"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">
            {lang === "ar"
              ? "الرقم المرجعي للعملية (اختياري)"
              : "Transaction Reference ID (optional)"}
          </label>
          <input
            type="text"
            dir="ltr"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="e.g. 12948573"
            className="w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
      </div>

      {/* Receipt Screenshot Upload */}
      <div>
        <label className="block text-xs font-bold mb-1.5">
          {lang === "ar" ? "صورة إشعار / إيصال التحويل" : "Transfer Screenshot Receipt"}
          <span className="text-accent ms-1">*</span>
        </label>

        {preview ? (
          <div className="relative flex items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3">
            <img
              src={preview}
              alt="Receipt preview"
              className="size-16 rounded-xl object-cover ring-1 ring-emerald-500/40"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <Check className="size-4" />
                {lang === "ar" ? "تم إرفاق الإشعار بنجاح" : "Receipt attached"}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {lang === "ar"
                  ? "سيقوم موظف المطعم بمطابقة الإشعار وتأكيد طلبك فورا"
                  : "Staff will review the receipt and confirm your order promptly"}
              </p>
            </div>
            <label className="tap rounded-lg border border-border bg-background/80 px-2.5 py-1.5 text-xs font-bold hover:bg-background cursor-pointer">
              {lang === "ar" ? "تغيير" : "Change"}
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        ) : (
          <label
            className={cn(
              "flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border/80 bg-background/40 p-5 text-center cursor-pointer transition-colors hover:border-accent hover:bg-accent/5",
              uploading && "opacity-60 pointer-events-none",
            )}
          >
            {uploading ? (
              <Loader2 className="size-6 animate-spin text-accent" />
            ) : (
              <Upload className="size-6 text-accent" />
            )}
            <div>
              <p className="text-xs font-bold text-foreground">
                {uploading
                  ? lang === "ar"
                    ? "جاري رفع الإشعار…"
                    : "Uploading receipt…"
                  : lang === "ar"
                    ? "اضغط هنا لرفع لقطة شاشة التحويل"
                    : "Click to upload transfer screenshot"}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {lang === "ar"
                  ? "JPG أو PNG أو WEBP حتى 10 ميجابايت"
                  : "JPG, PNG or WEBP up to 10MB"}
              </p>
            </div>
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        )}
      </div>
    </div>
  );
}
