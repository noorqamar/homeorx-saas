"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  MessageCircle,
  X,
  Send,
  RotateCcw,
  Calendar,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Clock,
  Sparkles,
} from "lucide-react";
import { CLINIC_INFO, CONSULTATION_SLOTS, getWhatsAppBookingUrl } from "@/data/clinic-info";
import type { ChatMessage } from "@/lib/clinic-chatbot";

function createWelcomeMessage(): ChatMessage {
  return {
    id: "welcome-1",
    role: "bot",
    text: "Assalam-o-Alaikum! Welcome to Dr. Noor ul Qamar Homeopathy Care.\n\nExplore our 8 clinical wings and 101+ treatments, or type any symptom in English or Roman Urdu (e.g., PCOS, Hair Fall, Eczema, Acidity, ED, Sciatica, Asthma, Child Care).",
    timestamp: "",
    quickReplies: [
      "All Treatments (8 Wings)",
      "Women's Health & PCOS",
      "Men's Health (Confidential)",
      "Hair Fall & Skin",
      "Digestive & Stomach",
      "Joint & Pain Care",
      "Respiratory & Allergy",
      "Child Health",
      "Book Appointment",
      "Clinic Timings & Address",
    ],
  };
}

const STORAGE_KEY = "homeorx_clinic_chatbot_v2";

export function FloatingWhatsApp() {
  const pathname = usePathname() || "/";
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(),
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  // Inline booking widget state
  const [showBookingWidget, setShowBookingWidget] = useState(false);
  const [bookMode, setBookMode] = useState<"Online Consultation" | "In-Clinic Visit (Lahore)">(
    "Online Consultation"
  );
  const [bookSlot, setBookSlot] = useState<string>(CONSULTATION_SLOTS[0].value);
  const [bookName, setBookName] = useState("");
  const [bookPhone, setBookPhone] = useState("");
  const [bookConcern, setBookConcern] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Hydrate conversation from sessionStorage
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      }
    } catch {
      // ignore storage access issues
    }
  }, []);

  // Persist conversation to sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // ignore quota/private mode errors
    }
  }, [messages]);

  // Smooth scroll to bottom on open/new messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping, isOpen, showBookingWidget]);

  // Escape key closes chat window cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const sendUserMessage = (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: clean,
      timestamp: new Date().toLocaleTimeString("en-PK", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    setTimeout(async () => {
      try {
        const { generateBotReply } = await import("@/lib/clinic-chatbot");
        const reply = generateBotReply(clean, pathname);
        setIsTyping(false);
        setMessages((prev) => [...prev, reply]);
        if (reply.startBookingFlow) {
          setShowBookingWidget(true);
        } else {
          setShowBookingWidget(false);
        }
      } catch {
        setIsTyping(false);
      }
    }, 180);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendUserMessage(inputValue);
  };

  const handleResetChat = async () => {
    try {
      const { getInitialBotMessage } = await import("@/lib/clinic-chatbot");
      setMessages([getInitialBotMessage(pathname)]);
    } catch {
      setMessages([createWelcomeMessage()]);
    }
    setShowBookingWidget(false);
    setBookName("");
    setBookPhone("");
    setBookConcern("");
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const waUrl = getWhatsAppBookingUrl({
      name: bookName.trim(),
      phone: bookPhone.trim(),
      concern: bookConcern.trim() || "General Consultation",
      preferredTime: bookSlot,
      consultationType: bookMode,
    });

    const confirmMsg: ChatMessage = {
      id: `book-confirm-${Date.now()}`,
      role: "bot",
      text: `Appointment Summary Ready for ${bookName.trim() || "Patient"}:\n• Mode: ${bookMode}\n• Preferred Slot: ${bookSlot} PKT\n• Concern: ${bookConcern.trim() || "General Consultation"}\n\nTap below to send directly to Dr. Noor ul Qamar's clinic WhatsApp desk (${CLINIC_INFO.phone}) for slot confirmation.`,
      timestamp: new Date().toLocaleTimeString("en-PK", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      whatsappUrl: waUrl,
      whatsappLabel: "Confirm Slot on WhatsApp",
      quickReplies: ["Clinic Timings & Address", "Online Consultation Info"],
    };

    setShowBookingWidget(false);
    setMessages((prev) => [...prev, confirmMsg]);
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const latestQuickReplies =
    messages.length > 0 ? messages[messages.length - 1]?.quickReplies || [] : [];

  return (
    <aside
      aria-label="Dr. Noor ul Qamar Clinic Chatbot"
      className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 flex flex-col items-end gap-2.5 pointer-events-none"
    >
      {/* ================= CHATBOT DRAWER ================= */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Chat with Dr. Noor ul Qamar Care Assistant"
          className="pointer-events-auto w-[calc(100vw-24px)] sm:w-[395px] h-[76vh] sm:h-[540px] max-h-[600px] bg-white border border-[#dcdcdc] rounded-[4px] shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-200"
        >
          {/* Chatbot Header */}
          <div className="bg-gradient-to-r from-[#4f6070] via-[#3b4c5b] to-[#006699] border-b-2 border-[#5bb7ed] text-white px-3.5 py-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-[#5bb7ed] bg-[#ecf6ff] shrink-0">
                <Image
                  src="/images/dr-noorul-qamar-studio.jpg"
                  alt="Dr. Noor ul Qamar"
                  width={64}
                  height={70}
                  className="w-full h-full object-cover object-top"
                />
                <span
                  title="Online"
                  className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#25D366] border-2 border-white rounded-full"
                />
              </div>

              <div className="min-w-0">
                <h2 className="font-heading text-sm font-bold text-white leading-tight truncate flex items-center gap-1.5">
                  <span>Dr. Noor ul Qamar</span>
                  <Sparkles className="w-3.5 h-3.5 text-[#77c2ef] shrink-0" />
                </h2>
                <p className="text-[11px] text-[#bce4fb] truncate">
                  Clinic &amp; Online Assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <a
                href={CLINIC_INFO.whatsappDefaultUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Direct WhatsApp Chat"
                aria-label="Open Direct WhatsApp"
                className="w-8 h-8 rounded-[2px] bg-[#25D366] hover:bg-[#1fb857] text-white flex items-center justify-center transition-colors"
              >
                <MessageCircle className="w-4 h-4 fill-current" />
              </a>

              <button
                type="button"
                onClick={handleResetChat}
                title="Reset Conversation"
                aria-label="Reset Chat"
                className="w-8 h-8 rounded-[2px] bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close Chatbot"
                aria-label="Close Chatbot"
                className="w-8 h-8 rounded-[2px] bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto bg-[#f6f8fa] p-3.5 space-y-3 text-xs sm:text-[13px]">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[90%] rounded-[4px] px-3.5 py-2.5 shadow-2xs space-y-2 leading-relaxed ${
                      isUser
                        ? "bg-[#4d5fcb] text-white"
                        : msg.isEmergency
                        ? "bg-red-50 border border-red-300 text-red-950"
                        : "bg-white border border-[#e5e5e5] text-[#333333]"
                    }`}
                  >
                    {msg.isEmergency && (
                      <div className="flex items-center gap-1.5 text-red-700 font-bold text-xs">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>Immediate Hospital Care Advised</span>
                      </div>
                    )}

                    <p className="whitespace-pre-line">{msg.text}</p>

                    {/* Structured Info / Condition / Kit Card inside Bot Reply */}
                    {msg.card && (
                      <div className="mt-2 p-2.5 rounded-[3px] bg-[#f4f9fd] border border-[#cce4fb] space-y-1.5 text-[#333333]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-heading font-bold text-xs text-[#0195e5]">
                            {msg.card.title}
                          </span>
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-white border border-[#cce4fb] text-[#4f6070] rounded-[2px] shrink-0">
                            {msg.card.badge}
                          </span>
                        </div>
                        {msg.card.subtitle && (
                          <p className="text-[11px] text-[#666666]">{msg.card.subtitle}</p>
                        )}
                        {msg.card.bullets && msg.card.bullets.length > 0 && (
                          <ul className="space-y-1 pt-0.5 text-[11px] text-[#555555]">
                            {msg.card.bullets.map((b, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {msg.card.linkHref && (
                          <div className="pt-1">
                            {msg.card.external ? (
                              <a
                                href={msg.card.linkHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4d5fcb] hover:underline"
                              >
                                <span>{msg.card.linkLabel || "Open Link"}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <Link
                                href={msg.card.linkHref}
                                onClick={() => setIsOpen(false)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4d5fcb] hover:underline"
                              >
                                <span>{msg.card.linkLabel || "View Details"}</span>
                                <ArrowRight className="w-3 h-3" />
                              </Link>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Direct Pre-filled WhatsApp Action Button */}
                    {msg.whatsappUrl && (
                      <a
                        href={msg.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[2px] bg-[#25D366] hover:bg-[#1fa855] text-white font-bold text-[11px] transition-colors shadow-2xs"
                      >
                        <MessageCircle className="w-3.5 h-3.5 fill-current" />
                        <span>{msg.whatsappLabel || "Continue on WhatsApp"}</span>
                      </a>
                    )}
                  </div>

                  <span className="text-[10px] text-[#595959] mt-0.5 px-1">
                    {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {/* Interactive In-Chat Appointment Scheduler */}
            {showBookingWidget && (
              <form
                onSubmit={handleBookingSubmit}
                className="bg-white border border-[#5bb7ed] rounded-[4px] p-3.5 space-y-2.5 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-[#eeeeee] pb-2">
                  <span className="font-heading font-bold text-xs text-[#333333] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#0195e5]" />
                    <span>Schedule Private Consultation</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowBookingWidget(false)}
                    className="text-[11px] text-[#595959] hover:text-[#333333]"
                  >
                    Hide
                  </button>
                </div>

                {/* Mode Toggle */}
                <div className="grid grid-cols-2 gap-1.5">
                  {(["Online Consultation", "In-Clinic Visit (Lahore)"] as const).map(
                    (mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setBookMode(mode)}
                        className={`py-1.5 px-2 rounded-[2px] border text-[11px] font-bold transition-colors ${
                          bookMode === mode
                            ? "bg-[#4d5fcb] text-white border-[#4d5fcb]"
                            : "bg-[#f8f9fa] text-[#555555] border-[#dcdcdc]"
                        }`}
                      >
                        {mode === "Online Consultation" ? "Online Audio/Video" : "In-Clinic Lahore"}
                      </button>
                    )
                  )}
                </div>

                {/* Slot Selector */}
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#0195e5] shrink-0" />
                  <select
                    aria-label="Preferred Evening Slot"
                    value={bookSlot}
                    onChange={(e) => setBookSlot(e.target.value)}
                    className="flex-1 text-xs border border-[#dcdcdc] rounded-[2px] px-2 py-1.5 bg-white text-[#333333] focus:outline-hidden focus:border-[#5bb7ed]"
                  >
                    {CONSULTATION_SLOTS.map((slot) => (
                      <option key={slot.value} value={slot.value}>
                        {slot.label} (PKT)
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="text"
                  required
                  value={bookName}
                  onChange={(e) => setBookName(e.target.value)}
                  placeholder="Your Full Name*"
                  aria-label="Patient Name"
                  className="w-full text-base sm:text-xs border border-[#dcdcdc] rounded-[2px] px-2.5 py-1.5 focus:outline-hidden focus:border-[#5bb7ed]"
                />

                <input
                  type="tel"
                  required
                  value={bookPhone}
                  onChange={(e) => setBookPhone(e.target.value)}
                  placeholder="Phone / WhatsApp Number*"
                  aria-label="Phone Number"
                  className="w-full text-base sm:text-xs border border-[#dcdcdc] rounded-[2px] px-2.5 py-1.5 focus:outline-hidden focus:border-[#5bb7ed]"
                />

                <input
                  type="text"
                  required
                  value={bookConcern}
                  onChange={(e) => setBookConcern(e.target.value)}
                  placeholder="Main Health Concern (e.g. PCOS, Hair Fall)*"
                  aria-label="Health Concern"
                  className="w-full text-base sm:text-xs border border-[#dcdcdc] rounded-[2px] px-2.5 py-1.5 focus:outline-hidden focus:border-[#5bb7ed]"
                />

                <button
                  type="submit"
                  className="w-full py-2 px-3 bg-[#25D366] hover:bg-[#1fa855] text-white font-bold text-xs rounded-[2px] flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 fill-current" />
                  <span>Prepare Appointment &amp; Send</span>
                </button>
              </form>
            )}

            {/* Typing Dots */}
            {isTyping && (
              <div className="flex items-center gap-1 bg-white border border-[#e5e5e5] rounded-[4px] px-3 py-2 w-14">
                <span className="w-1.5 h-1.5 bg-[#5bb7ed] rounded-full animate-bounce [animation-delay:-0.2s]" />
                <span className="w-1.5 h-1.5 bg-[#5bb7ed] rounded-full animate-bounce [animation-delay:-0.1s]" />
                <span className="w-1.5 h-1.5 bg-[#5bb7ed] rounded-full animate-bounce" />
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Quick Replies Strip */}
          {latestQuickReplies.length > 0 && (
            <div className="bg-white border-t border-[#eeeeee] px-3 py-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
              {latestQuickReplies.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendUserMessage(chip)}
                  className="px-2.5 py-1 rounded-full bg-[#eef8fe] hover:bg-[#5bb7ed] hover:text-white text-[#0195e5] border border-[#cce4fb] text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {/* Message Input Bar */}
          <form
            onSubmit={handleFormSubmit}
            className="bg-white border-t border-[#e5e5e5] p-2.5 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask symptoms, timings..."
              aria-label="Ask Dr. Noor ul Qamar Care Assistant"
              className="flex-1 min-w-0 h-10 px-3 bg-[#f6f8fa] border border-[#dcdcdc] focus:border-[#5bb7ed] focus:bg-white rounded-[3px] text-base sm:text-xs text-[#333333] placeholder-[#888888] focus:outline-hidden"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isTyping}
              aria-label="Send message"
              className="w-10 h-10 rounded-[3px] bg-[#4d5fcb] hover:bg-[#3c4ba5] disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* ================= FLOATING LAUNCHER BUTTON ================= */}
      <div className="flex items-center gap-3 group pointer-events-auto">
        {/* Desktop Tooltip when closed */}
        {!isOpen && (
          <span className="hidden md:inline-flex items-center px-3 py-1.5 rounded-full bg-[#4f6070]/95 text-white text-xs font-medium shadow-lg backdrop-blur-xs border border-[#5bb7ed]/40 transition-all duration-300 transform translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 pointer-events-none">
            Chat with Dr. Noor ul Qamar
          </span>
        )}

        <button
          type="button"
          onClick={() => {
            setIsOpen((prev) => !prev);
            setTimeout(() => inputRef.current?.focus(), 120);
          }}
          aria-expanded={isOpen}
          aria-label={
            isOpen
              ? "Close Dr. Noor ul Qamar Care Assistant"
              : "Chat with Dr. Noor ul Qamar"
          }
          className={`relative flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 min-w-[48px] min-h-[48px] rounded-full text-white shadow-xl hover:scale-105 active:scale-95 transition-all duration-300 focus:outline-hidden focus:ring-4 ${
            isOpen
              ? "bg-[#4f6070] hover:bg-[#3b4c5b] focus:ring-[#5bb7ed]/40"
              : "bg-gradient-to-br from-[#0195e5] to-[#4d5fcb] hover:from-[#0184cc] hover:to-[#3c4ba5] focus:ring-[#5bb7ed]/40"
          }`}
        >
          {!isOpen && (
            <span className="absolute -inset-1 rounded-full bg-[#5bb7ed]/35 animate-ping -z-10" />
          )}

          {isOpen ? (
            <X className="w-6 h-6" />
          ) : (
            <MessageCircle className="w-6 h-6 sm:w-7 sm:h-7 fill-current" />
          )}

          {/* Live Online Status Indicator Dot */}
          {!isOpen && (
            <span className="absolute top-0 right-0 w-3 h-3 sm:w-3.5 sm:h-3.5 bg-[#25D366] border-2 border-white rounded-full" />
          )}
        </button>
      </div>
    </aside>
  );
}
