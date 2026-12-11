// Account screen reached from the profile (from the prototype): who is signed in, signing out, and the
// two-step disable / delete. Disable hides the profile from raters and organisers; delete removes personal data.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, LogOut, ShieldOff, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../../components/ui/dialog";
import { toast } from "sonner";
import { cn } from "../../utils/twMerge";
import { clearCookies } from "../../utils/cookies.helpers";
import { ink, onInk, onInkMuted, accentBg } from "../events/manual/lib/event-theme";
import { useProfileView } from "./use-profile-view";
import { PROFILE_KEY, deleteAccount, setAccountStatus } from "./profile-api";
import { Backdrop, ghostBtn, glass, glassBtn, line, liquid, liquidCls, field, inputCls } from "./profile-ui";

const canConfirm = (action: "disable" | "delete", step: number, confirmation: string) => step === 2 && (action === "disable" || confirmation.trim().toLowerCase() === "delete");
const textBtn = "-ml-3 mt-1 inline-flex min-h-11 items-center px-3 text-sm font-semibold underline underline-offset-4 active:opacity-70 disabled:opacity-50";

export default function ProfileAccountPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { profile, status } = useProfileView();
  const [action, setAction] = useState<"disable" | "delete" | null>(null);
  const [step, setStep] = useState(1);
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const start = (next: "disable" | "delete") => { setStep(1); setConfirmation(""); setError(""); setAction(next); };
  const signOut = () => { clearCookies(); queryClient.clear(); navigate("/", { replace: true }); };

  const changeStatus = async (next: "active" | "disabled") => {
    setBusy(true);
    try {
      await setAccountStatus(next);
      await queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
      toast.success(next === "disabled" ? "Account disabled. You can reactivate it here." : "Account reactivated.");
      setAction(null);
    } catch (e) {
      toast.error((e as { message?: string }).message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    if (!action || !canConfirm(action, step, confirmation)) return;
    if (action === "disable") return changeStatus("disabled");
    setBusy(true);
    setError("");
    try {
      await deleteAccount();
      toast.success("Your account and personal information have been deleted.");
      signOut();
    } catch (e) {
      // e.g. money still in a wallet, or an upcoming event: the server says what to do first.
      setError((e as { message?: string }).message || "Could not delete your account.");
    } finally {
      setBusy(false);
    }
  };

  const button = "flex h-12 w-full items-center justify-center rounded-full text-[15px] font-bold active:scale-[0.98] disabled:opacity-50";

  return (
    <div className="rating-rater relative min-h-screen overflow-hidden pb-12" style={{ ...ink, ...onInk }}>
      <Backdrop photo={profile.photo} />
      <div className="relative mx-auto max-w-md px-5">
        <header className="flex h-[4.5rem] items-center">
          <Link to="/profile" aria-label="Back to profile" className={glassBtn} style={glass}><ArrowLeft className="h-5 w-5" /></Link>
        </header>

        <main>
          <h1 className="mt-2 text-[clamp(2.1rem,11vw,2.9rem)] font-extrabold leading-[0.98] tracking-tight">Account</h1>

          <div className={cn(liquidCls, "mt-6 p-5")} style={liquid}>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={onInkMuted}>Signed in with</p>
            <p className="mt-1 text-[17px] font-extrabold tracking-tight">{profile.phone}</p>
          </div>

          <button type="button" className={cn(ghostBtn, "mt-3 h-14 rounded-full")} style={{ ...line, ...onInk }} onClick={signOut}><LogOut className="h-4 w-4" /> Sign out</button>

          <footer className="mt-10 border-t pt-5 text-sm leading-relaxed" style={line}>
            <p style={onInkMuted}>{status === "disabled" ? "Your account is disabled. Organisers and raters can't see your profile. Your information is saved." : "Taking a break? Disable your account to hide your profile from organizers without losing your information."}</p>
            {status === "disabled" ? (
              <button type="button" className={textBtn} style={onInk} disabled={busy} onClick={() => changeStatus("active")}>Reactivate account</button>
            ) : (
              <button type="button" className={textBtn} style={onInk} onClick={() => start("disable")}>Disable account</button>
            )}
            <p className="mt-4" style={onInkMuted}>Leaving permanently? Delete your account and personal information. This cannot be undone.</p>
            <button type="button" className={textBtn} style={onInk} onClick={() => start("delete")}>Delete account</button>
          </footer>
        </main>
      </div>
      <Dialog open={action !== null} onOpenChange={(open) => { if (!open) { setAction(null); setConfirmation(""); setStep(1); } }}>
        <DialogContent className="rating-rater w-[calc(100%-2rem)] max-w-sm rounded-3xl border p-6" style={{ ...ink, ...onInk, ...line }}>
          {action && <>
            {action === "delete" ? <Trash2 className="h-6 w-6" style={{ color: "hsl(var(--event-full))" }} /> : <ShieldOff className="h-6 w-6" style={onInkMuted} />}
            <p className="text-xs font-semibold" style={onInkMuted}>Confirmation {step} of 2</p>
            <DialogTitle className="pr-5 text-2xl font-bold">{step === 1 ? (action === "delete" ? "Delete your account?" : "Disable your account?") : (action === "delete" ? "Permanently delete?" : "Confirm disabling")}</DialogTitle>
            <DialogDescription className="leading-relaxed" style={onInkMuted}>
              {action === "delete"
                ? "Your profile, photo, details, past events and padel rating will be deleted, and your name is removed from past event entries. Payment records are kept, without your details, as the law requires. There is no undo."
                : "Your profile will be hidden from organisers and raters. Your information stays saved, and you can reactivate from Account."}
            </DialogDescription>
            {action === "delete" && step === 2 && <label className="space-y-2 text-sm font-medium" htmlFor="delete-confirmation">
              <span className="block">Type <strong>delete</strong> to confirm</span>
              <input id="delete-confirmation" className={inputCls} style={{ ...field, ...onInk }} value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} />
            </label>}
            {error && <p role="alert" className="text-sm leading-relaxed" style={{ color: "hsl(var(--event-full))" }}>{error}</p>}
            <div className="mt-2 flex flex-col gap-2">
              <button type="button" className={button} style={action === "delete" && step === 2 ? { backgroundColor: "hsl(var(--event-full))", color: "#fff" } : accentBg}
                disabled={busy || (step === 2 && !canConfirm(action, step, confirmation))} onClick={() => (step === 1 ? setStep(2) : finish())}>
                {step === 1 ? "Continue" : action === "delete" ? "Permanently delete account" : "Confirm disable"}
              </button>
              <button type="button" className={button} style={onInk} onClick={() => setAction(null)}>Keep my account</button>
            </div>
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
