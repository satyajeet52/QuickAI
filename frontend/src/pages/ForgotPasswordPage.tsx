import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Mail, ArrowRight, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setSent(true);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-2xl font-bold font-display text-foreground">QuickAI</span>
          </Link>
          <h1 className="text-3xl font-bold font-display text-foreground">Reset Password</h1>
          <p className="text-muted-foreground mt-2">
            {sent ? "Check your email for the reset link" : "Enter your email to receive a reset link"}
          </p>
        </div>

        {sent ? (
          <div className="bg-card rounded-2xl p-6 border border-border card-shadow text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl gradient-bg flex items-center justify-center mx-auto">
              <Mail className="w-8 h-8 text-primary-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">
              We sent a password reset link to <span className="text-foreground font-medium">{email}</span>. Check your inbox and click the link to reset your password.
            </p>
            <Link to="/auth" className="inline-flex items-center gap-2 text-primary hover:underline text-sm">
              <ArrowLeft className="w-4 h-4" /> Back to login
            </Link>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-4 bg-card rounded-2xl p-6 border border-border card-shadow">
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 bg-secondary border-border text-foreground"
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full gradient-bg text-primary-foreground hover:opacity-90 transition-opacity"
                disabled={loading}
              >
                {loading ? "Sending..." : "Send Reset Link"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
            <p className="text-center text-muted-foreground mt-6 text-sm">
              <Link to="/auth" className="text-primary hover:underline font-medium">
                Back to login
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
