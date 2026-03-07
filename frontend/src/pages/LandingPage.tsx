import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Sparkles, Zap, MessageSquare, CreditCard, ArrowRight, Star, Image, Users, Mail, Shield } from "lucide-react";

const LandingPage = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl gradient-bg flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold font-display text-foreground">QuickAI</span>
        </div>
        <div className="flex items-center gap-4">
          {user ? (
            <Link to="/chat">
              <Button className="gradient-bg text-primary-foreground hover:opacity-90">
                Open Chat <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/auth">
                <Button variant="ghost" className="text-muted-foreground hover:text-foreground">Sign In</Button>
              </Link>
              <Link to="/auth">
                <Button className="gradient-bg text-primary-foreground hover:opacity-90">Get Started</Button>
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section className="text-center px-6 pt-20 pb-32 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-secondary mb-8">
          <Star className="w-4 h-4 text-primary" />
          <span className="text-sm text-muted-foreground">AI-Powered Content Creation</span>
        </div>
        <h1 className="text-5xl md:text-7xl font-bold font-display leading-tight mb-6">
          Your Quick &{" "}
          <span className="gradient-text">Intelligent AI</span>
          <br />
          <span className="gradient-text">Assistant</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10">
          Generate text content instantly with QuickAI. Fast, powerful, and easy to use. 
          Start chatting with AI that understands you.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link to={user ? "/chat" : "/auth"}>
            <Button size="lg" className="gradient-bg text-primary-foreground hover:opacity-90 px-8 h-12 text-base glow-shadow">
              Start Creating <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 pb-24 max-w-6xl mx-auto">
        <h2 className="text-3xl md:text-4xl font-bold font-display text-center mb-4">Powerful Features</h2>
        <p className="text-muted-foreground text-center mb-12">Everything you need to create amazing content with AI</p>
        <div className="grid md:grid-cols-4 gap-6">
          {[
            { icon: Zap, title: "AI Text Generation", desc: "Generate high-quality content using advanced AI models." },
            { icon: Image, title: "Image Generation", desc: "Create stunning realistic images from text prompts." },
            { icon: MessageSquare, title: "Chat History", desc: "All your conversations saved and searchable." },
            { icon: CreditCard, title: "Simple Credits", desc: "Pay only for what you use with our flexible credit system." },
          ].map((f, i) => (
            <div key={i} className="bg-card border border-border rounded-2xl p-6 hover:border-primary/30 transition-colors card-shadow">
              <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center mb-4">
                <f.icon className="w-6 h-6 text-primary-foreground" />
              </div>
              <h3 className="text-xl font-semibold font-display mb-2 text-foreground">{f.title}</h3>
              <p className="text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* About */}
      <section className="px-6 pb-24 max-w-6xl mx-auto">
        <h2 className="text-3xl md:text-4xl font-bold font-display text-center mb-4">About QuickAI</h2>
        <p className="text-muted-foreground text-center mb-12 max-w-2xl mx-auto">
          Built for creators, developers, and professionals who need powerful AI at their fingertips.
        </p>
        <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-card border border-border rounded-2xl p-8 card-shadow">
            <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center mb-4">
              <Users className="w-6 h-6 text-primary-foreground" />
            </div>
            <h3 className="text-xl font-semibold font-display mb-3 text-foreground">Our Mission</h3>
            <p className="text-muted-foreground leading-relaxed">
              QuickAI makes advanced AI accessible to everyone. We believe powerful tools shouldn't be complicated.
              Whether you're writing content, generating images, or brainstorming ideas — we've got you covered with
              state-of-the-art models at an affordable price.
            </p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-8 card-shadow">
            <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center mb-4">
              <Shield className="w-6 h-6 text-primary-foreground" />
            </div>
            <h3 className="text-xl font-semibold font-display mb-3 text-foreground">Why Choose Us</h3>
            <ul className="text-muted-foreground space-y-2">
              <li className="flex items-start gap-2"><Star className="w-4 h-4 text-primary mt-1 shrink-0" /> High-quality text & image generation</li>
              <li className="flex items-start gap-2"><Star className="w-4 h-4 text-primary mt-1 shrink-0" /> Secure, server-side AI processing</li>
              <li className="flex items-start gap-2"><Star className="w-4 h-4 text-primary mt-1 shrink-0" /> Simple credit-based pricing — no subscriptions</li>
              <li className="flex items-start gap-2"><Star className="w-4 h-4 text-primary mt-1 shrink-0" /> Conversation history saved automatically</li>
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-24 max-w-4xl mx-auto">
        <div className="gradient-cta rounded-3xl p-12 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-display text-primary-foreground mb-4">Ready to Get Started?</h2>
          <p className="text-primary-foreground/80 mb-8">Join thousands of creators using QuickAI to generate amazing content.</p>
          <Link to={user ? "/chat" : "/auth"}>
            <Button size="lg" className="bg-background text-foreground hover:bg-background/90 px-8 h-12">
              Create Free Account
            </Button>
          </Link>
        </div>
      </section>

      {/* Contact */}
      <section className="px-6 pb-24 max-w-4xl mx-auto text-center">
        <h2 className="text-3xl md:text-4xl font-bold font-display mb-4">Contact Us</h2>
        <p className="text-muted-foreground mb-8">Have questions or feedback? We'd love to hear from you.</p>
        <a
          href="mailto:satyajeetgautam12@gmail.com"
          className="inline-flex items-center gap-3 px-6 py-4 rounded-2xl bg-card border border-border hover:border-primary/40 transition-colors card-shadow"
        >
          <Mail className="w-6 h-6 text-primary" />
          <span className="text-foreground font-medium">satyajeetgautam12@gmail.com</span>
        </a>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg gradient-bg flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-foreground">QuickAI</span>
          </div>
          <p className="text-sm text-muted-foreground">© 2026 QuickAI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
