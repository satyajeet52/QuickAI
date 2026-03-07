import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles, Check, Zap, Coins } from "lucide-react";
import { useState } from "react";

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  onUpgrade: (credits: number) => void;
}

const CREDIT_PACKS = [
  { credits: 50, price: "$4.99", popular: false },
  { credits: 100, price: "$8.99", popular: true },
  { credits: 500, price: "$29.99", popular: false },
];

const UpgradeModal = ({ open, onClose, onUpgrade }: UpgradeModalProps) => {
  const [selected, setSelected] = useState(1);
  const [loading, setLoading] = useState(false);

  const handlePurchase = async () => {
    setLoading(true);
    await onUpgrade(CREDIT_PACKS[selected].credits);
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-md">
        <DialogTitle className="sr-only">Buy Credits</DialogTitle>
        <div className="text-center py-4">
          <div className="w-16 h-16 rounded-2xl gradient-bg flex items-center justify-center mx-auto mb-4">
            <Coins className="w-8 h-8 text-primary-foreground" />
          </div>
          <h2 className="text-2xl font-bold font-display text-foreground mb-2">Buy Credits</h2>
          <p className="text-muted-foreground mb-6">
            Choose a credit pack to continue chatting with AI.
          </p>

          <div className="space-y-3 mb-6">
            {CREDIT_PACKS.map((pack, i) => (
              <button
                key={pack.credits}
                onClick={() => setSelected(i)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 transition-all ${
                  selected === i
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Zap className={`w-5 h-5 ${selected === i ? "text-primary" : "text-muted-foreground"}`} />
                  <span className="font-medium text-foreground">{pack.credits} credits</span>
                  {pack.popular && (
                    <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full">Popular</span>
                  )}
                </div>
                <span className="font-bold text-foreground">{pack.price}</span>
              </button>
            ))}
          </div>

          <Button
            onClick={handlePurchase}
            disabled={loading}
            className="w-full gradient-bg text-primary-foreground hover:opacity-90 h-11"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            {loading ? "Processing..." : `Buy ${CREDIT_PACKS[selected].credits} Credits — ${CREDIT_PACKS[selected].price}`}
          </Button>
          <p className="text-xs text-muted-foreground mt-3">💳 Demo mode — credits added instantly</p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UpgradeModal;
