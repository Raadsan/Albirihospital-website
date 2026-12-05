"use client"

import { useEffect, useRef, useState, type MouseEvent } from "react"
import Link from "next/link"
import { CalendarDays, Stethoscope } from "lucide-react"
import { useLanguage } from "@/components/language-provider"
import styles from "./FloatingQuickLinks.module.css"

function WhatsAppIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" focusable="false">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
    )
}

const links = [
    { label: "Appointment", href: "/appointment", icon: CalendarDays, color: "appointment", external: false },
    { label: "Doctors", href: "/about/doctors", icon: Stethoscope, color: "doctors", external: false },
    { label: "WhatsApp", href: "https://wa.me/252610331166", icon: WhatsAppIcon, color: "whatsapp", external: true },
] as const

export function FloatingQuickLinks() {
    const { t } = useLanguage()
    const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false)
    const whatsappRef = useRef<HTMLAnchorElement>(null)
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    useEffect(() => {
        if (!isWhatsAppOpen) return

        const handlePointerDown = (event: PointerEvent) => {
            if (whatsappRef.current && !whatsappRef.current.contains(event.target as Node)) {
                setIsWhatsAppOpen(false)
            }
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setIsWhatsAppOpen(false)
            }
        }

        document.addEventListener("pointerdown", handlePointerDown)
        document.addEventListener("keydown", handleKeyDown)

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown)
            document.removeEventListener("keydown", handleKeyDown)
        }
    }, [isWhatsAppOpen])

    useEffect(() => {
        return () => {
            if (closeTimerRef.current) {
                clearTimeout(closeTimerRef.current)
            }
        }
    }, [])

    const handleWhatsAppClick = (event: MouseEvent<HTMLAnchorElement>) => {
        if (!isWhatsAppOpen) {
            event.preventDefault()
            setIsWhatsAppOpen(true)
            return
        }

        if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current)
        }
        closeTimerRef.current = setTimeout(() => {
            setIsWhatsAppOpen(false)
            closeTimerRef.current = null
        }, 200)
    }

    return (
        <nav aria-label={t("Quick links")} dir="ltr" className={styles.rail}>
            {links.map(({ label, href, icon: Icon, color, external }) => {
                const isWhatsApp = color === "whatsapp"

                return (
                    <Link
                        key={href}
                        ref={isWhatsApp ? whatsappRef : undefined}
                        href={href}
                        prefetch={false}
                        target={external ? "_blank" : undefined}
                        rel={external ? "noopener noreferrer" : undefined}
                        aria-label={isWhatsApp && isWhatsAppOpen ? t("Chat on WhatsApp") : t(label)}
                        aria-expanded={isWhatsApp ? isWhatsAppOpen : undefined}
                        data-open={isWhatsApp ? (isWhatsAppOpen ? "true" : "false") : undefined}
                        onClick={isWhatsApp ? handleWhatsAppClick : undefined}
                        className={`${styles.action} ${styles[color]}`}
                    >
                        <span aria-hidden="true" className={styles.icon}>
                            <Icon />
                        </span>
                        <span aria-hidden="true" className={styles.label}>
                            <span className={styles.labelClip}>
                                <span dir="auto" className={styles.labelText}>{t(label)}</span>
                            </span>
                        </span>
                    </Link>
                )
            })}
        </nav>
    )
}
