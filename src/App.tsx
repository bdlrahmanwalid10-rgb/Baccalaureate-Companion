import { useEffect, useState } from "react";
import { sections, videos, APP_URL, CHANNEL_URL } from "./data";
import { Reveal } from "./Reveal";
import { FeatureCard } from "./FeatureCard";
import { VideoCard } from "./VideoCard";

const toAr = (n: number) => n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

function CountUp({ to }: { to: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min((t - start) / 1400, 1);
      setV(Math.round((1 - Math.pow(1 - p, 3)) * to));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{toAr(v)}</>;
}

function useScrollState() {
  const [progress, setProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? (h.scrollTop / max) * 100 : 0);
      setScrolled(h.scrollTop > 30);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const ids = [...sections.map((s) => s.id), "videos"];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => e.isIntersecting && setActive(e.target.id));
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  return { progress, scrolled, active };
}

function Navbar({ progress, scrolled, active }: { progress: number; scrolled: boolean; active: string }) {
  const links = [...sections.map((s) => ({ id: s.id, label: s.short })), { id: "videos", label: "الفيديوهات" }];
  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled ? "border-b border-white/5 bg-bg/70 backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <a href="#top" className="flex shrink-0 items-center gap-2.5 font-extrabold">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-gold to-gold-deep text-lg text-bg shadow-[0_0_24px_rgba(232,184,92,0.35)]">
            ر
          </span>
          <span className="hidden text-white sm:block">رفيق البكالوريا</span>
        </a>

        <nav className="hide-scroll flex flex-1 items-center gap-1 overflow-x-auto">
          {links.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition-all duration-300 ${
                active === l.id
                  ? "bg-gold/15 font-bold text-gold"
                  : "text-dim hover:bg-white/5 hover:text-white"
              }`}
            >
              {l.label}
            </a>
          ))}
        </nav>

        <a
          href={APP_URL}
          className="hidden shrink-0 rounded-full bg-gold px-5 py-2 text-sm font-bold text-bg transition hover:bg-[#f3c874] md:block"
        >
          ادخل التطبيق
        </a>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-transparent">
        <div
          className="h-full origin-right bg-gradient-to-l from-gold via-[#fff2cf] to-gold-deep"
          style={{ width: `${progress}%` }}
        />
      </div>
    </header>
  );
}

function Hero() {
  const allTitles = sections.flatMap((s) => s.items.map((i) => `${i.icon} ${i.title}`));
  const total = sections.reduce((a, s) => a + s.items.length, 0);
  const stats = [
    { n: total, label: "قسم مشروح" },
    { n: sections.length, label: "محاور رئيسية" },
    { n: videos.shorts.length + 1, label: "فيديو شرح" },
  ];

  return (
    <section id="top" className="relative overflow-hidden pb-16 pt-32 sm:pt-40">
      <div className="pointer-events-none absolute inset-0">
        <div className="grid-bg absolute inset-0" />
        <div className="blob -right-20 top-0 h-80 w-80 bg-gold" />
        <div className="blob left-[-6rem] top-40 h-96 w-96 bg-[#7c4a12]" style={{ animationDelay: "-6s" }} />
        <div className="blob left-1/3 top-[-4rem] h-64 w-64 bg-[#b5792a]/60" style={{ animationDelay: "-11s" }} />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg to-transparent" />
      </div>

      <div className="relative mx-auto max-w-4xl px-5 text-center">
        <Reveal>
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 text-sm font-medium text-gold backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
            </span>
            الدليل الكامل
          </span>
        </Reveal>

        <Reveal delay={100}>
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.25] tracking-tight sm:text-6xl">
            إزاي تستخدم <br className="sm:hidden" />
            <span className="gold-text">رفيق البكالوريا؟</span>
          </h1>
        </Reveal>

        <Reveal delay={200}>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-9 text-dim">
            شرح مفصّل لكل قسم في المنصة، خطوة بخطوة، من أول ما تفتح حسابك لحد ما تاخد شهادتك.
          </p>
        </Reveal>

        <Reveal delay={300}>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <a
              href={APP_URL}
              className="btn-shine rounded-full bg-gradient-to-l from-gold to-[#f3c874] px-8 py-3.5 font-bold text-bg shadow-[0_10px_40px_-10px_rgba(232,184,92,0.7)] transition hover:-translate-y-0.5"
            >
              ادخل التطبيق
            </a>
            <a
              href="#start"
              className="rounded-full border border-white/10 bg-white/5 px-8 py-3.5 font-bold text-white backdrop-blur transition hover:border-gold/40 hover:bg-white/10"
            >
              ابدأ الشرح ↓
            </a>
            <a
              href="#videos"
              className="rounded-full border border-white/10 bg-white/5 px-8 py-3.5 font-bold text-white backdrop-blur transition hover:border-gold/40 hover:bg-white/10"
            >
              ▶ شاهد الفيديوهات
            </a>
          </div>
        </Reveal>

        <Reveal delay={400}>
          <div className="mx-auto mt-14 grid max-w-xl grid-cols-3 divide-x divide-x-reverse divide-white/10 rounded-3xl border border-white/10 bg-white/[0.03] py-5 backdrop-blur">
            {stats.map((s) => (
              <div key={s.label} className="px-2">
                <div className="text-3xl font-extrabold text-gold sm:text-4xl">
                  <CountUp to={s.n} />
                </div>
                <div className="mt-0.5 text-xs text-dim sm:text-sm">{s.label}</div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>

      {/* marquee */}
      <div
        className="relative mt-16 overflow-hidden"
        style={{
          maskImage: "linear-gradient(to right, transparent, #000 12%, #000 88%, transparent)",
          WebkitMaskImage: "linear-gradient(to right, transparent, #000 12%, #000 88%, transparent)",
        }}
      >
        <div className="marquee-track flex w-max gap-3">
          {[...allTitles, ...allTitles].map((t, i) => (
            <span
              key={i}
              className="whitespace-nowrap rounded-full border border-white/10 bg-white/[0.03] px-5 py-2 text-sm text-dim"
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function SectionBlock({ s, index }: { s: (typeof sections)[number]; index: number }) {
  return (
    <section id={s.id} className="relative py-14 sm:py-20">
      <div className="grid gap-8 lg:grid-cols-[300px_1fr] lg:gap-14">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal>
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold tracking-widest text-gold">
                المحور {toAr(index + 1)} / {toAr(sections.length)}
              </span>
              <span className="h-px flex-1 bg-gradient-to-l from-gold/50 to-transparent" />
            </div>
            <div className="float mt-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-gold/25 bg-gradient-to-br from-gold/20 to-transparent text-3xl">
              {s.icon}
            </div>
            <h2 className="mt-5 text-3xl font-extrabold leading-tight text-white">{s.title}</h2>
            <p className="mt-3 leading-8 text-dim">{s.subtitle}</p>
          </Reveal>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {s.items.map((item, i) => (
            <Reveal key={item.n} delay={(i % 2) * 120} className={item.wide ? "md:col-span-2" : ""}>
              <FeatureCard item={item} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Videos() {
  return (
    <section id="videos" className="relative py-14 sm:py-20">
      <Reveal>
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-bold tracking-widest text-gold">القناة</span>
          <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">
            فيديوهات <span className="gold-text">شرح القناة</span>
          </h2>
          <p className="mt-4 leading-8 text-dim">
            كل فيديو تتفرج عليه جوه الصفحة نفسها من غير ما تفتح يوتيوب. اضغط على الفيديو وهيشتغل فورًا.
          </p>
        </div>
      </Reveal>

      <div className="mx-auto mt-12 grid max-w-4xl gap-5 sm:grid-cols-3">
        {videos.shorts.map((v, i) => (
          <Reveal key={v.id} delay={i * 120}>
            <VideoCard id={v.id} title={v.title} vertical />
          </Reveal>
        ))}
      </div>
      <Reveal delay={100} className="mx-auto mt-5 max-w-4xl">
        <VideoCard id={videos.wide.id} title={videos.wide.title} />
      </Reveal>

      <Reveal>
        <p className="mt-8 text-center text-sm text-dim">
          عايز تتفرج على باقي الفيديوهات؟{" "}
          <a
            href={CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-gold underline-offset-4 hover:underline"
          >
            زور القناة مباشرة على يوتيوب ↗
          </a>
        </p>
      </Reveal>
    </section>
  );
}

function CTA() {
  return (
    <section className="py-14 sm:py-20">
      <Reveal>
        <div className="relative overflow-hidden rounded-[2rem] border border-gold/20 bg-gradient-to-br from-[#1c1608] via-card to-card px-6 py-16 text-center sm:px-12">
          <div className="blob -top-20 right-10 h-60 w-60 bg-gold" style={{ opacity: 0.2 }} />
          <div className="blob -bottom-24 left-10 h-60 w-60 bg-[#b5792a]" style={{ opacity: 0.2, animationDelay: "-8s" }} />
          <div className="relative">
            <div className="text-5xl">🚀</div>
            <h2 className="mt-5 text-3xl font-extrabold text-white sm:text-4xl">جاهز تبدأ رحلتك؟</h2>
            <p className="mx-auto mt-4 max-w-lg leading-8 text-dim">
              اعمل حسابك دلوقتي وابدأ تجمّع نقاطك وتذاكر بنظام واضح، وفريقك مستنيك.
            </p>
            <a
              href={APP_URL}
              className="btn-shine pulse-ring mt-8 inline-block rounded-full bg-gradient-to-l from-gold to-[#f3c874] px-10 py-4 text-lg font-extrabold text-bg transition hover:-translate-y-1"
            >
              ادخل التطبيق دلوقتي
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export default function App() {
  const { progress, scrolled, active } = useScrollState();

  return (
    <div className="relative min-h-screen bg-bg font-sans text-white">
      <Navbar progress={progress} scrolled={scrolled} active={active} />
      <Hero />
      <main className="mx-auto max-w-6xl px-5 sm:px-6">
        {sections.map((s, i) => (
          <div key={s.id}>
            {i > 0 && <div className="h-px bg-gradient-to-l from-transparent via-white/10 to-transparent" />}
            <SectionBlock s={s} index={i} />
          </div>
        ))}
        <div className="h-px bg-gradient-to-l from-transparent via-white/10 to-transparent" />
        <Videos />
        <CTA />
      </main>
      <footer className="border-t border-white/5 py-8 text-center text-sm text-dim">
        © {toAr(new Date().getFullYear())} رفيق البكالوريا — كل الحقوق محفوظة
      </footer>
    </div>
  );
}
