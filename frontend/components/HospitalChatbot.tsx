"use client"

import { Fragment, FormEvent, ReactNode, useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import axios from "axios"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import {
  Bot,
  CalendarDays,
  ExternalLink,
  MessageCircleMore,
  PhoneCall,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react"

import api from "@/app/api/api"
import { useLanguage } from "@/components/language-provider"
import type { Language } from "@/lib/i18n/translations"

const WHATSAPP_NUMBER = "252610331166"
const EMERGENCY_NUMBER = "4446"

type LocalizedText = Record<Language, string>

type ChatAction = {
  label: string
  href: string
  kind: "primary" | "whatsapp" | "emergency"
  external?: boolean
}

type ChatMessage = {
  id: string
  role: "assistant" | "user"
  content: string
  action?: ChatAction
  isError?: boolean
}

const copy: Record<
  Language,
  {
    openLabel: string
    closeLabel: string
    resetLabel: string
    title: string
    status: string
    thinking: string
    welcome: string
    prompt: string
    placeholder: string
    send: string
    disclaimer: string
    fallbackError: string
    emergencyFallback: string
    emergencyLabel: string
    whatsappLabel: string
    whatsappPrefix: string
  }
> = {
  en: {
    openLabel: "Open Albirri AI support",
    closeLabel: "Close support chat",
    resetLabel: "Start new chat",
    title: "Albirri Assistant",
    status: "AI Support · Online",
    thinking: "Albirri Assistant is typing...",
    welcome:
      "Hi! I’m Albirri Assistant. Ask me anything about our doctors, departments, health checkup packages & prices, appointments, branches, news, or emergency care.",
    prompt: "Common questions",
    placeholder: "Type your question...",
    send: "Send message",
    disclaimer: "General hospital info only · Emergency: 4446",
    fallbackError:
      "I’m having trouble connecting right now. Please try again shortly or reach our team directly on WhatsApp.",
    emergencyFallback:
      `For urgent medical help or an ambulance, please call ${EMERGENCY_NUMBER} right now. Albirri Hospital’s emergency department is open 24/7.`,
    emergencyLabel: `Call emergency ${EMERGENCY_NUMBER}`,
    whatsappLabel: "Ask on WhatsApp",
    whatsappPrefix: "Hello Albirri Hospital, I need help with this question: ",
  },
  so: {
    openLabel: "Fur taageerada AI ee Albirri",
    closeLabel: "Xir wada hadalka taageerada",
    resetLabel: "Bilow sheeko cusub",
    title: "Kaaliyaha Albirri",
    status: "Taageero AI · Online",
    thinking: "Kaaliyaha Albirri wuu kuu qorayaa...",
    welcome:
      "Salaan! Waxaan ahay Kaaliyaha Albirri. I weydii wax kasta oo ku saabsan dhakhaatiirta, waaxyaha, xirmooyinka baaritaanka & qiimaha, ballamaha, xarumaha, wararka, ama gurmadka.",
    prompt: "Su’aalaha caanka ah",
    placeholder: "Qor su’aashaada...",
    send: "Dir fariinta",
    disclaimer: "Macluumaad guud oo keliya · Gurmad: 4446",
    fallbackError:
      "Hadda waxaa jirta dhibaato xagga xiriirka ah. Fadlan waxyar kadib mar kale isku day ama si toos ah ugala hadal kooxdayada WhatsApp.",
    emergencyFallback:
      `Gargaar caafimaad oo degdeg ah ama ambalaas, hadda wac ${EMERGENCY_NUMBER}. Waaxda gurmadka ee Isbitaalka Albirri waxay furan tahay 24/7.`,
    emergencyLabel: `Wac gurmadka ${EMERGENCY_NUMBER}`,
    whatsappLabel: "Ku weydii WhatsApp",
    whatsappPrefix: "Salaan Albirri Hospital, waxaan caawimaad ka rabaa su’aashan: ",
  },
  ar: {
    openLabel: "افتح دعم البِرّي الذكي",
    closeLabel: "إغلاق محادثة الدعم",
    resetLabel: "بدء محادثة جديدة",
    title: "مساعد البِرّي",
    status: "دعم ذكي · متصل",
    thinking: "مساعد البِرّي يكتب...",
    welcome:
      "مرحباً! أنا مساعد البِرّي. اسألني أي شيء عن الأطباء والأقسام وباقات الفحص الطبي وأسعارها والمواعيد والفروع والأخبار أو الطوارئ.",
    prompt: "أسئلة شائعة",
    placeholder: "اكتب سؤالك...",
    send: "إرسال الرسالة",
    disclaimer: "معلومات عامة فقط · الطوارئ: 4446",
    fallbackError:
      "أواجه مشكلة في الاتصال حالياً. يرجى المحاولة مرة أخرى بعد قليل أو التواصل مباشرة مع فريقنا عبر واتساب.",
    emergencyFallback:
      `للمساعدة الطبية العاجلة أو سيارة الإسعاف، اتصل الآن بالرقم ${EMERGENCY_NUMBER}. قسم الطوارئ في مستشفى البِرّي مفتوح على مدار الساعة.`,
    emergencyLabel: `اتصل بالطوارئ ${EMERGENCY_NUMBER}`,
    whatsappLabel: "اسأل عبر واتساب",
    whatsappPrefix: "مرحباً مستشفى البِرّي، أحتاج إلى مساعدة بخصوص هذا السؤال: ",
  },
}

const quickQuestions: Array<{ label: LocalizedText; query: LocalizedText }> = [
  {
    label: {
      en: "Our doctors",
      so: "Dhakhaatiirteena",
      ar: "أطباؤنا",
    },
    query: {
      en: "Which doctors are available at Albirri Hospital?",
      so: "Dhakhaatiirtee ayaa joogta Isbitaalka Albirri?",
      ar: "ما هم الأطباء المتاحون في مستشفى البِرّي؟",
    },
  },
  {
    label: {
      en: "Checkup packages",
      so: "Xirmooyinka baaritaanka",
      ar: "باقات الفحص الطبي",
    },
    query: {
      en: "What health checkup packages and prices do you offer?",
      so: "Xirmooyin baaritaan caafimaad oo noocee ah iyo qiimahooda ayaad bixisaan?",
      ar: "ما باقات الفحص الطبي وأسعارها لديكم؟",
    },
  },
  {
    label: {
      en: "Book an appointment",
      so: "Qabso ballan",
      ar: "حجز موعد",
    },
    query: {
      en: "How can I book an appointment?",
      so: "Sideen ballan u qabsan karaa?",
      ar: "كيف يمكنني حجز موعد؟",
    },
  },
  {
    label: {
      en: "Locations & emergency",
      so: "Goobaha & gurmadka",
      ar: "المواقع والطوارئ",
    },
    query: {
      en: "Where is Albirri Hospital located and what is the emergency number?",
      so: "Xaggee ku yaallaan xarumaha Isbitaalka Albirri waana maxay lambarka gurmadku?",
      ar: "أين تقع فروع مستشفى البِرّي وما رقم الطوارئ؟",
    },
  },
]

const emergencyKeywords = [
  "emergency",
  "urgent",
  "ambulance",
  "accident",
  "bleeding",
  "unconscious",
  "chest pain",
  "gurmad",
  "degdeg",
  "ambalaas",
  "shil",
  "dhiig bax",
  "miyir dabool",
  "طوارئ",
  "اسعاف",
  "إسعاف",
  "حادث",
  "عاجل",
]

function isEmergencyQuestion(question: string) {
  const normalized = question.toLocaleLowerCase()
  return emergencyKeywords.some((keyword) => normalized.includes(keyword))
}

function whatsappQuestionUrl(question: string, language: Language) {
  const message = `${copy[language].whatsappPrefix}${question}`
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

function renderInlineFormatting(text: string): ReactNode[] {
  // Supports simple **bold** segments safely without dangerouslySetInnerHTML.
  const segments = text.split(/(\*\*[^*]+\*\*)/g)
  return segments.map((segment, index) => {
    if (segment.startsWith("**") && segment.endsWith("**") && segment.length > 4) {
      return (
        <strong key={index} className="font-semibold text-slate-900">
          {segment.slice(2, -2)}
        </strong>
      )
    }
    return <Fragment key={index}>{segment}</Fragment>
  })
}

function FormattedMessage({ content, isUser }: { content: string; isUser: boolean }) {
  if (isUser) {
    return <p className="whitespace-pre-wrap break-words">{content}</p>
  }

  const lines = content.split(/\r?\n/)
  const blocks: ReactNode[] = []
  let listItems: string[] = []

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return
    blocks.push(
      <ul key={`${keyPrefix}-list`} className="mt-1.5 space-y-1 ps-4 list-disc marker:text-blue-500">
        {listItems.map((item, idx) => (
          <li key={idx} className="leading-5">
            {renderInlineFormatting(item)}
          </li>
        ))}
      </ul>
    )
    listItems = []
  }

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim()
    if (!line) {
      flushList(`line-${index}`)
      return
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/)
    if (bulletMatch) {
      listItems.push(bulletMatch[1])
      return
    }

    flushList(`line-${index}`)
    blocks.push(
      <p key={`line-${index}`} className={blocks.length > 0 ? "mt-2 leading-5" : "leading-5"}>
        {renderInlineFormatting(line)}
      </p>
    )
  })

  flushList("end")

  return <div className="break-words">{blocks}</div>
}

function ActionLink({ action }: { action: ChatAction }) {
  const className =
    action.kind === "whatsapp"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
      : action.kind === "emergency"
        ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
        : "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"

  const content = (
    <>
      {action.kind === "emergency" ? (
        <PhoneCall aria-hidden="true" className="size-3.5" />
      ) : action.kind === "primary" ? (
        <CalendarDays aria-hidden="true" className="size-3.5" />
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 fill-current">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
      )}
      <span>{action.label}</span>
      {action.external ? <ExternalLink aria-hidden="true" className="size-3" /> : null}
    </>
  )

  const styles = `mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 ${className}`

  if (action.href.startsWith("/")) {
    return (
      <Link href={action.href} className={styles}>
        {content}
      </Link>
    )
  }

  return (
    <a
      href={action.href}
      target={action.external ? "_blank" : undefined}
      rel={action.external ? "noopener noreferrer" : undefined}
      className={styles}
    >
      {content}
    </a>
  )
}

function TypingIndicator({ label }: { label: string }) {
  return (
    <div className="flex items-end gap-2 justify-start" role="status" aria-label={label}>
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
        <Bot aria-hidden="true" className="size-3.5" />
      </span>
      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
        <span className="size-2 rounded-full bg-blue-500/70 animate-bounce [animation-delay:-0.3s]" />
        <span className="size-2 rounded-full bg-blue-500/70 animate-bounce [animation-delay:-0.15s]" />
        <span className="size-2 rounded-full bg-blue-500/70 animate-bounce" />
      </div>
    </div>
  )
}

function ChatbotPanel({ language }: { language: Language }) {
  const currentCopy = copy[language]
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: currentCopy.welcome,
    },
  ])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const messageSequenceRef = useRef(0)
  const panelId = useId()
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" })
  }, [messages, isLoading, prefersReducedMotion])

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus()
    }
  }, [isOpen])

  function resetConversation() {
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: currentCopy.welcome,
      },
    ])
    setInput("")
    setIsLoading(false)
  }

  async function askQuestion(question: string) {
    const cleanQuestion = question.trim()
    if (!cleanQuestion || isLoading) return

    messageSequenceRef.current += 1
    const messageId = messageSequenceRef.current.toString()

    // Exclude the initial static welcome message and error messages from AI history.
    const historyPayload = messages
      .filter((msg) => msg.id !== "welcome" && !msg.isError)
      .slice(-10)
      .map((msg) => ({
        role: msg.role,
        content: msg.content,
      }))

    setMessages((current) => [
      ...current,
      {
        id: `${messageId}-user`,
        role: "user",
        content: cleanQuestion,
      },
    ])
    setInput("")
    setIsLoading(true)

    try {
      const response = await api.post<{
        success: boolean
        data?: { reply?: string; action?: ChatAction }
        error?: string
      }>("/assistant/chat", {
        message: cleanQuestion,
        language,
        history: historyPayload,
      })

      const replyText = response.data?.data?.reply?.trim()
      const action = response.data?.data?.action

      if (!replyText) {
        throw new Error("Empty assistant reply")
      }

      setMessages((current) => [
        ...current,
        {
          id: `${messageId}-assistant`,
          role: "assistant",
          content: replyText,
          action,
        },
      ])
    } catch (error: unknown) {
      let errorMessage = currentCopy.fallbackError
      if (axios.isAxiosError(error)) {
        const apiError = error.response?.data?.error
        if (typeof apiError === "string" && apiError.trim()) {
          errorMessage = apiError.trim()
        }
      }

      if (isEmergencyQuestion(cleanQuestion)) {
        setMessages((current) => [
          ...current,
          {
            id: `${messageId}-assistant`,
            role: "assistant",
            content: currentCopy.emergencyFallback,
            action: {
              label: currentCopy.emergencyLabel,
              href: `tel:${EMERGENCY_NUMBER}`,
              kind: "emergency",
            },
            isError: true,
          },
        ])
      } else {
        setMessages((current) => [
          ...current,
          {
            id: `${messageId}-assistant`,
            role: "assistant",
            content: errorMessage,
            action: {
              label: currentCopy.whatsappLabel,
              href: whatsappQuestionUrl(cleanQuestion, language),
              kind: "whatsapp",
              external: true,
            },
            isError: true,
          },
        ])
      }
    } finally {
      setIsLoading(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void askQuestion(input)
  }

  return (
    <div
      className="fixed bottom-4 left-4 z-[70] sm:bottom-6 sm:left-6"
      dir={language === "ar" ? "rtl" : "ltr"}
      onKeyDown={(event) => {
        if (event.key === "Escape") setIsOpen(false)
      }}
    >
      <AnimatePresence>
        {isOpen ? (
          <motion.section
            id={panelId}
            role="dialog"
            aria-label={currentCopy.title}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: "easeOut" }}
            className="mb-3 flex h-[min(620px,calc(100dvh-7rem))] w-[calc(100vw-2rem)] max-w-[390px] flex-col overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.24)]"
          >
            <header className="relative overflow-hidden bg-gradient-to-br from-[#163a8a] via-[#1e40af] to-[#2459c4] px-5 py-4 text-white">
              <div
                aria-hidden="true"
                className="absolute -right-10 -top-12 size-32 rounded-full bg-emerald-300/20 blur-2xl"
              />
              <div className="relative flex items-center gap-3">
                <div className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
                  <Bot aria-hidden="true" className="size-5.5" />
                  <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-[#1e40af] bg-emerald-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate text-sm font-bold">{currentCopy.title}</h2>
                    <Sparkles aria-hidden="true" className="size-3.5 text-emerald-300" />
                  </div>
                  <p className="mt-0.5 text-xs text-blue-100">{currentCopy.status}</p>
                </div>
                {messages.length > 1 ? (
                  <button
                    type="button"
                    onClick={resetConversation}
                    aria-label={currentCopy.resetLabel}
                    title={currentCopy.resetLabel}
                    className="flex size-8 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                  >
                    <RotateCcw aria-hidden="true" className="size-4" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label={currentCopy.closeLabel}
                  className="flex size-9 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <X aria-hidden="true" className="size-4.5" />
                </button>
              </div>
            </header>

            <div
              className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-slate-50 to-white px-4 py-4"
              aria-live="polite"
              aria-relevant="additions"
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex items-end gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {message.role === "assistant" ? (
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                      <Bot aria-hidden="true" className="size-3.5" />
                    </span>
                  ) : null}
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[13px] shadow-sm ${
                      message.role === "user"
                        ? "rounded-br-md bg-[#1e40af] text-white"
                        : "rounded-bl-md border border-slate-200/80 bg-white text-slate-700"
                    }`}
                  >
                    <FormattedMessage content={message.content} isUser={message.role === "user"} />
                    {message.action ? <ActionLink action={message.action} /> : null}
                  </div>
                </div>
              ))}

              {isLoading ? <TypingIndicator label={currentCopy.thinking} /> : null}

              {messages.length === 1 && !isLoading ? (
                <div className="pt-1">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    {currentCopy.prompt}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quickQuestions.map((question) => (
                      <button
                        key={question.label.en}
                        type="button"
                        onClick={() => void askQuestion(question.query[language])}
                        className="rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
                      >
                        {question.label[language]}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <div ref={messagesEndRef} />
            </div>

            <div className="border-t border-slate-100 bg-white px-3.5 pb-3 pt-3">
              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <label htmlFor={`${panelId}-input`} className="sr-only">
                  {currentCopy.placeholder}
                </label>
                <input
                  ref={inputRef}
                  id={`${panelId}-input`}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={currentCopy.placeholder}
                  disabled={isLoading}
                  autoComplete="off"
                  maxLength={1000}
                  className="h-11 min-w-0 flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-70"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  aria-label={currentCopy.send}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#1e40af] text-white shadow-md shadow-blue-900/20 transition-all hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send aria-hidden="true" className="size-4.5" />
                </button>
              </form>
              <p className="mt-2 text-center text-[10px] font-medium text-slate-400">
                {currentCopy.disclaimer}
              </p>
            </div>
          </motion.section>
        ) : null}
      </AnimatePresence>

      <button
        type="button"
        aria-label={isOpen ? currentCopy.closeLabel : currentCopy.openLabel}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((current) => !current)}
        className="group flex items-center gap-2.5 rounded-full bg-[#1e40af] p-3.5 text-white shadow-[0_14px_34px_rgba(30,64,175,0.38)] ring-1 ring-white/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-800 hover:shadow-[0_18px_40px_rgba(30,64,175,0.42)] active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 sm:px-4"
      >
        <span className="relative flex size-6 items-center justify-center">
          {isOpen ? (
            <X aria-hidden="true" className="size-5" />
          ) : (
            <MessageCircleMore aria-hidden="true" className="size-5" />
          )}
          {!isOpen ? (
            <span className="absolute -right-1 -top-1 size-2.5 rounded-full border-2 border-[#1e40af] bg-emerald-400" />
          ) : null}
        </span>
        <span className="hidden text-sm font-semibold sm:inline">{currentCopy.title}</span>
      </button>
    </div>
  )
}

export function HospitalChatbot() {
  const { language } = useLanguage()

  return <ChatbotPanel key={language} language={language} />
}

export default HospitalChatbot
