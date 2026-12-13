import React, { useEffect } from 'react';
import {
  ArrowRight,
  Bot,
  CalendarDays,
  ChartNoAxesCombined,
  Dumbbell,
  FileText,
  Sparkles,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import NavBar from '../components/landing/NavBar';
import Footer from '../components/landing/Footer';
import SEO from '../components/SEO';
import { siteUrl } from '../config/site';

type BlogPost = {
  slug: string;
  title: string;
  category: string;
  date: string;
  readTime: string;
  excerpt: string;
  icon: typeof Dumbbell;
  sections: Array<{
    heading: string;
    body: string[];
  }>;
};

// Add future posts here. Keep newest posts first.
const blogPosts: BlogPost[] = [
  {
    slug: 'focused-program-creation-workflow',
    title: 'A focused program-creation workflow for online coaches.',
    category: 'Platform',
    date: 'July 17, 2026',
    readTime: '4 min read',
    excerpt:
      'Clients expect clear programs and professional delivery. Qore keeps client details, editable workouts and finished PDFs in one focused workspace.',
    icon: Sparkles,
    sections: [
      {
        heading: 'From scattered tools to one focused workflow',
        body: [
          'Qore is built around a simple belief: program-creation software should feel as considered as the coaching it supports. A trainer should not need disconnected tools to store the client brief, build a workout, attach exercise links and export a clean deliverable.',
          'The product focuses on that specific job. Build a workout, adjust it with context, review every detail, and export the result in a format that feels considered.',
        ],
      },
      {
        heading: 'Designed for independent online coaches',
        body: [
          'The strongest coaching businesses do not win by adding noise. They win by creating clarity. Clients should know what to do, why it matters, and how their progress is moving. Coaches should be able to see the same picture without hunting through scattered files and notes.',
          'Qore turns program creation into a clearer rhythm: capture, build, review, export, repeat. It does not claim to replace payments, scheduling or client messaging.',
        ],
      },
    ],
  },
  {
    slug: 'premium-pdfs-client-delivery',
    title: 'Why premium PDFs still matter in online coaching.',
    category: 'Delivery',
    date: 'July 17, 2026',
    readTime: '3 min read',
    excerpt:
      'A clean PDF is more than a file. It is the moment a training plan becomes something a client can understand, keep, and trust.',
    icon: FileText,
    sections: [
      {
        heading: 'A plan should look as serious as the work behind it',
        body: [
          'Coaches spend real time programming. The final plan should not look like it was patched together from screenshots, spreadsheets, and last-minute notes. QORE PDF exports are designed to make delivery feel intentional.',
          'That polish matters because clients read design as confidence. Clean spacing, structured sections, and clear training details make the plan easier to follow and easier to value.',
        ],
      },
      {
        heading: 'Professional delivery scales trust',
        body: [
          'When every client receives a consistent Qore output with the coach name, delivery feels more considered. It also saves the coach from rebuilding presentation work every time a program changes.',
          'QORE keeps the output close to the workflow, so coaches can spend less time formatting and more time coaching.',
        ],
      },
    ],
  },
  {
    slug: 'ai-that-supports-coaches',
    title: 'AI should support the coach, not replace the coach.',
    category: 'AI Engine',
    date: 'July 17, 2026',
    readTime: '3 min read',
    excerpt:
      'The best use of AI in fitness is not autopilot. It is assistance that helps a coach move faster while keeping judgment, taste, and context in human hands.',
    icon: Bot,
    sections: [
      {
        heading: 'Speed without giving up control',
        body: [
          'Qore uses AI as a support layer for workout drafting. The goal is not to remove the coach from the process. Every generated workout still needs professional review.',
          'A strong coaching experience still depends on context: goals, adherence, preferences, injuries, motivation, and the relationship between coach and client. AI can draft and organize, but the coach decides what is right.',
        ],
      },
      {
        heading: 'Useful AI feels quiet',
        body: [
          'The most valuable AI features do not make the product feel more complicated. They reduce friction. They help a trainer get to a better first draft, a clearer plan, or a faster adjustment.',
          'That is the direction QORE is built around: practical intelligence inside a premium coaching workflow.',
        ],
      },
    ],
  },
];

const featureNotes = [
  {
    icon: Dumbbell,
    title: 'Workout planning',
    text: 'Build structured training plans without spreadsheet drag.',
  },
  {
    icon: Bot,
    title: 'AI workout support',
    text: 'Create an editable workout starting point while keeping coach control.',
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Progress clarity',
    text: 'Review momentum, adherence, and next steps without noise.',
  },
  {
    icon: Users,
    title: 'Client delivery',
    text: 'Give clients a polished experience from plan to export.',
  },
];

const PostCard: React.FC<{ post: BlogPost; featured?: boolean }> = ({ post, featured = false }) => {
  const Icon = post.icon;

  return (
    <a
      href={`#${post.slug}`}
      className={`group block border border-[#EAEAEA] bg-white text-left no-underline transition-colors hover:border-black ${
        featured ? 'p-8 md:p-10' : 'p-6'
      }`}
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="flex h-11 w-11 items-center justify-center bg-black text-white">
          <Icon size={21} strokeWidth={1.7} />
        </div>
        <span className="font-inter text-xs font-semibold uppercase tracking-[0.16em] text-[#6F6F6F]">
          {post.category}
        </span>
      </div>
      <h2
        className={`font-instrument font-normal text-black transition-colors group-hover:text-[#4F4F4F] ${
          featured ? 'text-4xl md:text-6xl' : 'text-3xl'
        }`}
        style={{ lineHeight: 1.02, letterSpacing: '-1.2px' }}
      >
        {post.title}
      </h2>
      <p className="mt-5 font-inter text-sm leading-6 text-[#6F6F6F]">{post.excerpt}</p>
      <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 font-inter text-xs font-semibold uppercase tracking-[0.14em] text-[#8A8A8A]">
        <span className="inline-flex items-center gap-2">
          <CalendarDays size={14} strokeWidth={1.7} />
          {post.date}
        </span>
        <span>{post.readTime}</span>
      </div>
    </a>
  );
};

export default function BlogPage() {
  const navigate = useNavigate();
  const [featuredPost, ...secondaryPosts] = blogPosts;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-white flex flex-col">
      <SEO
        title={'Blog - QORE\u00ae'}
        description="QORE blog posts on workout building, AI diet planning, client progress tracking, premium PDF exports, and modern fitness coaching workflows."
        canonical={siteUrl('/blog')}
      />
      <NavBar />

      <main className="flex-1 relative z-10 w-full pt-40 pb-24">
        <div className="mx-auto w-full max-w-6xl px-6">
          <header className="border-b border-[#EAEAEA] pb-14">
            <span className="landing-section-tag mb-6 inline-block">QORE Blog</span>
            <h1
              className="max-w-5xl font-instrument text-5xl sm:text-7xl md:text-8xl font-normal text-black"
              style={{ lineHeight: 0.95, letterSpacing: '-2.46px' }}
            >
              Notes on coaching, systems, and <span className="italic text-[#6F6F6F]">better delivery</span>.
            </h1>
            <p className="mt-8 max-w-3xl font-inter text-lg sm:text-xl leading-relaxed text-[#6F6F6F]">
              Practical writing about client briefs, workout planning, professional review, AI-assisted drafts and client-ready PDFs.
            </p>
          </header>

          <section className="py-14" aria-label="Latest blog posts">
            <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#EAEAEA] pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="font-inter text-xs font-semibold uppercase tracking-[0.18em] text-[#6F6F6F]">
                  Latest posts
                </p>
                <h2 className="mt-2 font-inter text-2xl font-semibold text-black">Built to grow cleanly.</h2>
              </div>
              <p className="max-w-md font-inter text-sm leading-6 text-[#6F6F6F]">
                New posts automatically fit the same system: one featured story, then a clean archive grid.
              </p>
            </div>

            {featuredPost && <PostCard post={featuredPost} featured />}

            {secondaryPosts.length > 0 && (
              <div className="mt-6 grid gap-6 md:grid-cols-2">
                {secondaryPosts.map((post) => (
                  <PostCard key={post.slug} post={post} />
                ))}
              </div>
            )}
          </section>

          <section className="border-y border-[#EAEAEA] py-12" aria-label="QORE feature themes">
            <div className="grid gap-5 md:grid-cols-4">
              {featureNotes.map(({ icon: Icon, title, text }) => (
                <div key={title} className="border border-[#EAEAEA] bg-white p-6">
                  <div className="mb-5 flex h-10 w-10 items-center justify-center bg-black text-white">
                    <Icon size={19} strokeWidth={1.7} />
                  </div>
                  <h3 className="font-inter text-base font-semibold text-black">{title}</h3>
                  <p className="mt-3 font-inter text-sm leading-6 text-[#6F6F6F]">{text}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-16 py-16" aria-label="Full blog articles">
            {blogPosts.map((post, index) => {
              const Icon = post.icon;

              return (
                <article
                  key={post.slug}
                  id={post.slug}
                  className="scroll-mt-32 border-b border-[#EAEAEA] pb-16 last:border-b-0 last:pb-0"
                >
                  <div className="grid gap-10 md:grid-cols-[0.7fr_1.3fr] md:gap-16">
                    <aside className="md:sticky md:top-32 md:self-start">
                      <div className="mb-5 flex h-12 w-12 items-center justify-center bg-black text-white">
                        <Icon size={22} strokeWidth={1.7} />
                      </div>
                      <p className="font-inter text-xs font-semibold uppercase tracking-[0.18em] text-[#6F6F6F]">
                        {post.category}
                      </p>
                      <h2
                        className="mt-4 font-instrument text-4xl font-normal text-black md:text-5xl"
                        style={{ lineHeight: 1.02, letterSpacing: '-1.2px' }}
                      >
                        {post.title}
                      </h2>
                      <p className="mt-5 font-inter text-xs font-semibold uppercase tracking-[0.14em] text-[#8A8A8A]">
                        {post.date} / {post.readTime}
                      </p>
                    </aside>

                    <div className="space-y-10">
                      {post.sections.map((section) => (
                        <section key={section.heading}>
                          <h3 className="font-inter text-xl font-semibold text-black">{section.heading}</h3>
                          <div className="mt-5 space-y-5 font-inter text-lg leading-relaxed text-[#4F4F4F]">
                            {section.body.map((paragraph) => (
                              <p key={paragraph}>{paragraph}</p>
                            ))}
                          </div>
                        </section>
                      ))}

                      {index === 0 && (
                        <button
                          onClick={() => navigate('/app')}
                          className="group inline-flex items-center justify-center gap-3 rounded-full bg-black px-10 py-4 font-inter text-sm font-semibold text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
                        >
                          Open QORE App
                          <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
