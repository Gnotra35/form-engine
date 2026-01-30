import { Link } from "react-router";
import { Button } from "@identity-flow/design-system";
import { ArrowRight, ShieldCheck, Zap, BookOpen } from "lucide-react";

export function meta() {
    return [
        { title: "ID4U - Simplifying ID Card Process" },
        { name: "description", content: "The fastest way to create and manage professional ID cards." }
    ];
}

export default function LandingPage() {
    return (
        <div className="min-h-screen flex flex-col font-sans bg-white text-slate-900">
            {/* Header / Navbar */}
            <header className="bg-white/95 backdrop-blur-sm border-b border-slate-100 px-6 py-3 flex items-center justify-between sticky top-0 z-50 transition-all">
                <div className="flex items-center gap-2">
                    <div className="h-8 w-8 bg-purple-600 rounded-lg flex items-center justify-center text-white font-bold shadow-sm">
                        ID
                    </div>
                    <span className="text-lg font-bold tracking-tight text-slate-900 leading-none">ID4U</span>
                </div>

                <nav className="hidden md:flex items-center gap-6">
                    <Link to="/login" className="text-xs font-semibold text-slate-500 hover:text-purple-600 transition-colors uppercase tracking-wider">
                        Portal Login
                    </Link>
                    <Link to="/guide" className="text-xs font-semibold text-slate-500 hover:text-purple-600 transition-colors uppercase tracking-wider">
                        Resources
                    </Link>
                </nav>

                <div className="flex items-center gap-3">
                    <Button
                        asChild
                        size="sm"
                        className="hidden md:flex bg-purple-600 text-white hover:bg-purple-700 font-semibold px-5 rounded-full shadow-sm text-xs"
                    >
                        <Link to="/login">Get Started</Link>
                    </Button>
                    <Button variant="ghost" className="md:hidden" size="icon">
                        <span className="sr-only">Menu</span>
                        <Zap className="h-4 w-4" />
                    </Button>
                </div>
            </header>

            {/* Hero Section */}
            <main className="flex-1 flex flex-col items-center justify-center px-4 pt-20 pb-28 text-center relative overflow-hidden">
                {/* Subtle Grid Background */}
                <div className="absolute inset-0 -z-10 bg-white">
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
                    <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-purple-400 opacity-10 blur-[100px]" />
                </div>

                <div className="max-w-3xl mx-auto space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-700">


                    <h1 className="text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-[1.1]">
                        Identity Management <br />
                        <span className="text-purple-600">Simpler than ever.</span>
                    </h1>

                    <p className="text-sm md:text-base font-medium text-slate-500 max-w-lg mx-auto leading-relaxed">
                        The fastest, most secure way to create and verify professional ID cards.
                        A clean workflow for enterprise organizations.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-6">
                        <Button
                            asChild
                            size="lg"
                            className="bg-purple-600 text-white hover:bg-purple-700 h-11 px-8 rounded-full text-xs font-bold shadow-sm group"
                        >
                            <Link to="/public/search">
                                Access Digital Form
                                <ArrowRight className="ml-1.5 h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                            </Link>
                        </Button>

                        <div className="flex gap-2">
                            <Button
                                asChild
                                variant="outline"
                                size="lg"
                                className="border-slate-200 text-slate-600 hover:bg-slate-50 h-11 px-6 rounded-full text-xs font-bold"
                            >
                                <Link to="/login">
                                    Portal Login
                                </Link>
                            </Button>
                            <Button
                                asChild
                                variant="ghost"
                                size="lg"
                                className="text-slate-400 hover:text-purple-600 h-11 px-4 text-xs font-bold"
                            >
                                <Link to="/guide">
                                    User Guide
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>


            </main>

            {/* Footer */}
            <footer className="bg-white border-t border-slate-100 py-10 px-6 text-center">
                <div className="flex flex-col items-center gap-4">

                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">&copy; {new Date().getFullYear()} ID4U Identity Systems</p>
                </div>
            </footer>
        </div>
    );
}
