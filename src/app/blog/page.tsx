import Link from "next/link";
import Image from "next/image";
import {
  BookOpen,
  Calendar,
  Clock,
  ArrowRight,
  ChevronRight,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { BLOG_POSTS } from "@/data/blog-posts";
import { CLINIC_INFO } from "@/data/clinic-info";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { FloatingWhatsApp } from "@/components/public/floating-whatsapp";
import { SchemaMarkup } from "@/components/public/schema-markup";

export const metadata = {
  title: "Health & Wellness Blog | Thoughtful Homeopathy Insights | Doctor Dr. Noor ul Qamar",
  description:
    "Evidence-grounded health insights on hair fall, PCOS, stress, digestive wellness, allergies, and joint health written by Doctor Dr. Noor ul Qamar (D.H.M.S, R.H.M.P).",
  alternates: {
    canonical: "/blog",
  },
};

export default function BlogIndexPage() {
  const featuredPost = BLOG_POSTS[0];
  const otherPosts = BLOG_POSTS.slice(1);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#444444]">
      <SchemaMarkup
        type="clinic"
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Health & Wellness Blog", url: "/blog" },
        ]}
      />
      <SiteHeader />

      <main className="flex-1">
        {/* ================= HERO HEADER ================= */}
        <section className="bg-[#f4f7f9] border-b border-[#e5e5e5] py-2.5 sm:py-3 px-3 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto rounded-lg bg-gradient-to-r from-[#1b4d7e] via-[#1565a8] to-[#0294de] border-b-4 border-[#5bb7ed] text-white py-3.5 px-4 sm:py-4 sm:px-7 shadow-md lg:min-h-[150px] flex flex-col justify-center">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-5">
              <div className="space-y-1.5 flex-1 min-w-0 text-center lg:text-left">
                <span className="text-[10px] sm:text-[11px] font-bold text-[#bce4fb] tracking-wider uppercase bg-white/10 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-white/20 inline-block">
                  Patient Education & Clinical Guidance
                </span>
                <h1 className="font-heading text-lg sm:text-xl lg:text-[24px] font-bold tracking-tight leading-tight lg:whitespace-nowrap">
                  Health & Homeopathy Blog
                </h1>
                <p className="text-xs sm:text-sm text-white/90 leading-snug line-clamp-2 lg:line-clamp-1">
                  Clear, responsible, and empowering health articles to help you understand your body and make informed choices.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-row lg:flex-col items-stretch justify-center gap-2 shrink-0">
                <Link
                  href="/contact#book"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2 rounded-[2px] bg-[#5bb7ed] hover:bg-[#0195e5] text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider shadow-sm transition-all whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>Book Consult</span>
                </Link>
                <a
                  href={CLINIC_INFO.whatsappDefaultUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2 rounded-[2px] bg-[#153e66]/80 hover:bg-[#102f4f] text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider border border-white/25 transition-all whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400 shrink-0" />
                  <span>WhatsApp Chat</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ================= FEATURED POST SPOTLIGHT ================= */}
        {featuredPost && (
          <section className="py-5 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto">
            <div className="wellness-card overflow-hidden bg-white border border-sage-200/80 shadow-md">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 p-4 sm:p-7 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-center gap-3 text-xs text-sage-600">
                    <span className="font-bold text-forest-800 bg-forest-50 px-2.5 py-1 rounded-md border border-forest-200/60 uppercase tracking-wider">
                      Featured • {featuredPost.category}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{featuredPost.readingTime}</span>
                    </span>
                    <span>•</span>
                    <span>{featuredPost.date}</span>
                  </div>

                  <h2 className="font-heading text-2xl sm:text-3xl font-bold text-forest-950 hover:text-forest-800 transition-colors">
                    <Link href={`/blog/${featuredPost.slug}`}>{featuredPost.title}</Link>
                  </h2>

                  <p className="text-sm sm:text-base text-sage-800 leading-relaxed">
                    {featuredPost.excerpt}
                  </p>

                  <div className="pt-2">
                    <Link
                      href={`/blog/${featuredPost.slug}`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[2px] bg-[#4d5fcb] hover:bg-[#3c4ba5] text-white text-xs sm:text-sm font-bold shadow-md transition-all"
                    >
                      <span>Read Complete Article</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5 relative aspect-[16/10] rounded-[3px] overflow-hidden border border-sage-200/80 shadow-md bg-sage-50 group-hover:border-gold-400/50 transition-colors">
                  <Image
                    src={`/images/blog/${featuredPost.slug}.webp`}
                    alt={featuredPost.coverImageAlt}
                    width={600}
                    height={375}
                    priority
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="(max-width: 1024px) 100vw, 450px"
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= ALL ARTICLES GRID ================= */}
        <section className="pb-12 sm:pb-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="border-t border-sage-200 pt-8 mb-6 flex items-center justify-between">
            <h3 className="font-heading text-xl sm:text-2xl font-bold text-forest-950">
              All Health Articles
            </h3>
            <span className="text-xs text-sage-600 font-medium">
              Categorised by medical speciality
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {otherPosts.map((post) => (
              <article
                key={post.slug}
                className="wellness-card overflow-hidden bg-white p-6 flex flex-col justify-between group shadow-xs hover:border-gold-400/60 transition-all"
              >
                <div className="space-y-3">
                  {/* Thumbnail Image */}
                  <Link
                    href={`/blog/${post.slug}`}
                    className="block relative w-full aspect-[16/10] rounded-[2px] overflow-hidden bg-sage-50 border border-sage-200/60 shadow-xs mb-3 group-hover:border-gold-400/50 transition-colors"
                  >
                    <Image
                      src={`/images/blog/${post.slug}.webp`}
                      alt={post.coverImageAlt}
                      width={450}
                      height={280}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 768px) 100vw, 360px"
                    />
                  </Link>

                  <div className="flex items-center justify-between text-xs text-sage-600">
                    <span className="font-bold text-forest-800 bg-forest-50 px-2.5 py-0.5 rounded-md border border-forest-100">
                      {post.category}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{post.readingTime}</span>
                    </span>
                  </div>

                  <h4 className="font-sans text-lg font-semibold text-forest-950 group-hover:text-forest-800 transition-colors leading-snug">
                    <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                  </h4>

                  <p className="text-xs sm:text-sm text-sage-700 line-clamp-3 leading-relaxed">
                    {post.excerpt}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-sage-100 flex items-center justify-between">
                  <span className="text-[11px] text-sage-500">{post.date}</span>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-forest-900 group-hover:text-gold-600 transition-colors"
                  >
                    <span>Read Article</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {/* Consultation CTA Banner */}
          <div className="mt-14 p-8 rounded-[3px] bg-[#4f6070] text-white flex flex-col sm:flex-row items-center justify-between gap-6 border border-[#5f7182]">
            <div className="space-y-1 text-center sm:text-left">
              <h4 className="font-heading text-xl font-bold">Have Specific Questions About Your Health?</h4>
              <p className="text-xs sm:text-sm text-sage-300">
                Discuss your symptoms directly with Dr. Noor ul Qamar in a private consultation.
              </p>
            </div>
            <Link
              href="/contact#book"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-[2px] bg-[#5bb7ed] hover:bg-[#0195e5] text-white font-bold text-xs shadow-md shrink-0 transition-all"
            >
              <Calendar className="w-4 h-4" />
              <span>Book Appointment</span>
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}
