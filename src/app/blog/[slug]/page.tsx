import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Calendar,
  Clock,
  ArrowRight,
  ChevronRight,
  User,
  CheckCircle2,
  Share2,
  MessageCircle,
  Award,
  BookOpen,
} from "lucide-react";
import { BLOG_POSTS, getBlogPostBySlug } from "@/data/blog-posts";
import { getTreatmentBySlug } from "@/data/treatments";
import { CLINIC_INFO } from "@/data/clinic-info";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FloatingWhatsApp } from "@/components/public/floating-whatsapp";
import { SchemaMarkup } from "@/components/public/schema-markup";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({
    slug: p.slug,
  }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return { title: "Article Not Found" };
  }

  return {
    title: `${post.title} | Dr. Noor ul Qamar Health Blog`,
    description: post.excerpt,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      url: `https://dr.noorulqamar.com/blog/${post.slug}`,
      publishedTime: post.date,
      authors: ["Dr. Noor ul Qamar"],
    },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const relatedTreatments = post.relatedTreatmentSlugs
    .map((s) => getTreatmentBySlug(s))
    .filter(Boolean);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#444444]">
      <SchemaMarkup
        type="blog"
        blogData={{
          title: post.title,
          description: post.excerpt,
          date: post.date,
          slug: post.slug,
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Blog", url: "/blog" },
          { name: post.title, url: `/blog/${post.slug}` },
        ]}
      />
      <SiteHeader />

      <main className="flex-1">
        {/* ================= ARTICLE HEADER ================= */}
        <section className="bg-[#f4f7f9] border-b border-[#e5e5e5] py-2.5 sm:py-4 px-3 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto rounded-[3px] bg-[#4f6070] bg-gradient-to-r from-[#4f6070] via-[#3b4c5b] to-[#006699] border-b-4 border-[#5bb7ed] text-white py-3.5 px-4 sm:py-5 sm:px-8 space-y-2.5 shadow-sm">
            {/* Breadcrumb */}
            <nav className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-white/80">
              <Link href="/" className="hover:text-white transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3 h-3 opacity-60" />
              <Link href="/blog" className="hover:text-white transition-colors">
                Blog
              </Link>
              <ChevronRight className="w-3 h-3 opacity-60" />
              <span className="text-[#bce4fb] font-medium truncate">{post.title}</span>
            </nav>

            <div className="space-y-1.5 sm:space-y-2">
              <span className="text-[10px] sm:text-[11px] font-bold text-[#bce4fb] tracking-wider uppercase bg-[#354452]/80 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-[#5bb7ed]/40 inline-block">
                {post.category} • Clinical Guidance
              </span>

              <h1 className="font-heading text-xl sm:text-3xl font-bold tracking-tight leading-tight">
                {post.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs text-white/80 pt-0.5">
                <span className="inline-flex items-center gap-1 font-medium text-white">
                  <User className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#77c2ef]" />
                  <span>Dr. Noor ul Qamar</span>
                </span>
                <span className="hidden sm:inline">•</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#77c2ef]" />
                  <span>{post.date}</span>
                </span>
                <span className="hidden sm:inline">•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#77c2ef]" />
                  <span>{post.readingTime}</span>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ================= ARTICLE BODY & SIDEBAR ================= */}
        <section className="py-5 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
            {/* Article Content */}
            <div className="lg:col-span-8 space-y-8">
              {/* Featured Article Image */}
              <div className="wellness-card overflow-hidden bg-white border border-sage-200/80 shadow-md">
                <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] bg-sage-50 overflow-hidden">
                  <Image
                    src={`/images/blog/${post.slug}.webp`}
                    alt={post.coverImageAlt}
                    width={1200}
                    height={800}
                    priority
                    className="w-full h-full object-cover object-center"
                    sizes="(max-width: 1024px) 100vw, 800px"
                  />
                </div>
                <div className="p-4 bg-forest-50/70 border-t border-sage-200/60 text-xs text-sage-700 italic flex items-center justify-between">
                  <span>Clinical educational article written by Dr. Noor ul Qamar (D.H.M.S, R.H.M.P)</span>
                  <span className="font-semibold text-forest-900 hidden sm:inline">{post.category}</span>
                </div>
              </div>

              {/* Key Takeaways Box */}
              <div className="wellness-card p-6 sm:p-7 bg-forest-50/70 border border-forest-200/80 space-y-3 shadow-xs">
                <h2 className="font-heading text-lg font-bold text-forest-950 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Key Clinical Takeaways</span>
                </h2>
                <ul className="space-y-2 text-xs sm:text-sm text-forest-900">
                  {post.keyTakeaways.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-700 font-bold shrink-0 mt-0.5">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Main Text Content */}
              <div className="wellness-card p-6 sm:p-10 bg-white space-y-8 shadow-xs border border-sage-200/80">
                {post.content.map((section, idx) => (
                  <div key={idx} className="space-y-3">
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-forest-950">
                      {section.heading}
                    </h3>
                    <div className="space-y-3 text-sm sm:text-base text-sage-800 leading-relaxed">
                      {section.body.map((para, pIdx) => (
                        <p key={pIdx}>{para}</p>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Author Signature */}
                <div className="pt-6 border-t border-sage-200/80 flex items-center gap-4">
                  <div className="w-16 aspect-[926/1024] rounded-[3px] overflow-hidden border border-[#5bb7ed]/50 bg-[#cbe3ff] shrink-0 shadow-xs">
                    <Image
                      src="/images/dr-noorul-qamar-portrait.jpg"
                      alt="Dr. Noor ul Qamar, D.H.M.S, R.H.M.P"
                      width={120}
                      height={133}
                      className="w-full h-full object-cover object-[center_top]"
                    />
                  </div>
                  <div>
                    <span className="font-heading text-base font-semibold text-forest-950 block">
                      {CLINIC_INFO.doctorName}
                    </span>
                    <span className="font-sans text-xs text-gold-700 font-semibold block tracking-wide">
                      {CLINIC_INFO.qualifications} • 10 Years Experience
                    </span>
                    <span className="text-[11px] text-sage-600">
                      LDA Avenue 1, Lahore & Worldwide Online Consultations
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <aside className="lg:col-span-4 space-y-6">
              {/* Appointment CTA Box */}
              <div className="rounded-[3px] p-6 bg-[#4f6070] text-white space-y-4 border border-[#5f7182] shadow-md">
                <div className="flex items-center gap-3.5">
                  <div className="w-16 aspect-[926/1024] rounded-[3px] overflow-hidden border border-[#5bb7ed]/60 bg-[#cbe3ff] shrink-0">
                    <Image
                      src="/images/dr-noorul-qamar-portrait.jpg"
                      alt="Consultation with Dr. Noor ul Qamar"
                      width={120}
                      height={133}
                      className="w-full h-full object-cover object-[center_top]"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-[#77c2ef] uppercase tracking-wider block">
                      Clinical Consultation
                    </span>
                    <h3 className="font-heading text-lg font-bold leading-snug">
                      Discuss Your Symptoms With Dr. Noor ul Qamar
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-sage-200 leading-relaxed">
                  Personalised, confidential case-taking in Lahore and via online WhatsApp
                  consultations.
                </p>
                <div className="space-y-2 pt-2">
                  <Link
                    href="/contact#book"
                    className="w-full py-3 px-4 rounded-[2px] bg-[#5bb7ed] hover:bg-[#0195e5] text-white font-bold text-xs text-center block shadow-sm transition-all"
                  >
                    Book Appointment Slot
                  </Link>
                  <a
                    href={CLINIC_INFO.whatsappDefaultUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-[2px] bg-[#4d5fcb] hover:bg-[#3c4ba5] border border-forest-700 text-white font-bold text-xs text-center block transition-all"
                  >
                    Chat on WhatsApp
                  </a>
                </div>
              </div>

              {/* Related Treatment Links */}
              {relatedTreatments.length > 0 && (
                <div className="wellness-card p-6 bg-white border border-sage-200/80 shadow-xs space-y-3">
                  <h4 className="text-xs font-bold text-forest-900 uppercase tracking-wider">
                    Related Treatment Guides
                  </h4>
                  <div className="space-y-2">
                    {relatedTreatments.map((treatment) => treatment && (
                      <Link
                        key={treatment.slug}
                        href={`/treatments/${treatment.slug}`}
                        className="flex items-center justify-between p-2.5 rounded-[2px] hover:bg-forest-50 text-xs font-semibold text-forest-950 group transition-colors"
                      >
                        <span className="truncate">{treatment.title}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-sage-400 group-hover:text-forest-900 group-hover:translate-x-0.5 transition-all" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </section>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
