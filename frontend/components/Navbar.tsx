"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import {
  ArrowUpRight,
  Baby,
  BedDouble,
  CalendarDays,
  ChevronDown,
  FlaskConical,
  HeartPulse,
  Menu,
  Pill,
  ScanLine,
  Scissors,
  Stethoscope,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet"
import { useLanguage } from "@/components/language-provider"

const aboutItems: { title: string; href: string }[] = [
  { title: "About Us", href: "/about/us" },
  { title: "Doctors", href: "/about/doctors" },
  { title: "Leadership Team", href: "/about/leadership" },
  { title: "Hospital Overview", href: "/about/overview" },
]

const servicesItems: { title: string; href: string }[] = [
  { title: "Health Checkups", href: "/services/health-checkups" },
  { title: "Hospital Services", href: "/services/hospital-services" },
]

const departmentsItems: {
  title: string
  description: string
  href: string
  icon: LucideIcon
}[] = [
  {
    title: "Inpatient",
    description: "Comfortable wards and 24/7 nursing care.",
    href: "/departments/inpatient",
    icon: BedDouble,
  },
  {
    title: "Outpatient",
    description: "Consultations, diagnosis and same-day care.",
    href: "/departments/outpatient",
    icon: Stethoscope,
  },
  {
    title: "Theatre(OT)",
    description: "Modern operating rooms and surgical teams.",
    href: "/departments/theatre",
    icon: Scissors,
  },
  {
    title: "Specialties",
    description: "Expert care across key medical specialties.",
    href: "/departments/specialties",
    icon: HeartPulse,
  },
  {
    title: "Maternity",
    description: "Care for mothers and newborn babies.",
    href: "/departments/maternity",
    icon: Baby,
  },
  {
    title: "Pharmacy",
    description: "Safe medicines and pharmacist support.",
    href: "/departments/pharmacy",
    icon: Pill,
  },
  {
    title: "Laboratory",
    description: "Reliable testing and timely results.",
    href: "/departments/laboratory",
    icon: FlaskConical,
  },
  {
    title: "Radiology",
    description: "Digital X-ray and diagnostic imaging.",
    href: "/departments/radiology",
    icon: ScanLine,
  },
]

export function Navbar() {
  const { direction, t } = useLanguage()
  const shouldReduceMotion = useReducedMotion()
  const [departmentsOpen, setDepartmentsOpen] = React.useState(false)
  const [mobileDepartmentsOpen, setMobileDepartmentsOpen] = React.useState(false)
  const navbarRef = React.useRef<HTMLDivElement>(null)
  const closeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const cancelClose = React.useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const openDepartments = React.useCallback(() => {
    cancelClose()
    setDepartmentsOpen(true)
  }, [cancelClose])

  const closeDepartments = React.useCallback(() => {
    cancelClose()
    setDepartmentsOpen(false)
  }, [cancelClose])

  const scheduleClose = React.useCallback(() => {
    cancelClose()
    closeTimerRef.current = setTimeout(() => setDepartmentsOpen(false), 140)
  }, [cancelClose])

  React.useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!navbarRef.current?.contains(event.target as Node)) {
        closeDepartments()
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDepartments()
    }

    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)

    return () => {
      cancelClose()
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [cancelClose, closeDepartments])

  return (
    <motion.div
      ref={navbarRef}
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
      className="w-full bg-white border-b border-gray-200 shadow-sm relative z-40"
    >
      <div className="flex h-20 items-center justify-between max-w-7xl mx-auto px-4 md:px-8 w-full">
        {/* Brand/Logo */}
        <div className="flex-1 flex items-center">
          <Link href="/" className="flex items-center">
            <Image
              src="/images/LOGO2-01.png"
              alt="Albiri Logo"
              width={140}
              height={50}
              className="object-contain"
              priority
            />
          </Link>
        </div>

        {/* Navigation - Hidden on Mobile */}
        <div className="hidden lg:flex flex-1 items-center justify-center">
          <NavigationMenu>
          <NavigationMenuList className="gap-2">
            {/* Home */}
            <NavigationMenuItem onFocus={closeDepartments}>
              <NavigationMenuLink
                render={<Link href="/" />}
                className={cn(navigationMenuTriggerStyle(), "bg-transparent text-zinc-800 font-medium hover:bg-blue-50 hover:text-[#1e40af] focus:bg-blue-50 focus:text-[#1e40af] data-[active]:bg-blue-50 data-[state=open]:bg-blue-50")}
              >
                {t("Home")}
              </NavigationMenuLink>
            </NavigationMenuItem>

            {/* About */}
            <NavigationMenuItem onPointerEnter={closeDepartments} onFocus={closeDepartments}>
              <NavigationMenuTrigger className="bg-transparent text-zinc-800 font-medium hover:bg-blue-50 hover:text-[#1e40af] focus:bg-blue-50 focus:text-[#1e40af] data-[active]:bg-blue-50 data-[state=open]:bg-blue-50">{t("About")}</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-[200px] gap-3 p-4">
                  {aboutItems.map((item) => (
                    <ListItem key={item.title} title={t(item.title)} href={item.href} />
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>

            {/* Services */}
            <NavigationMenuItem onPointerEnter={closeDepartments} onFocus={closeDepartments}>
              <NavigationMenuTrigger className="bg-transparent text-zinc-800 font-medium hover:bg-blue-50 hover:text-[#1e40af] focus:bg-blue-50 focus:text-[#1e40af] data-[active]:bg-blue-50 data-[state=open]:bg-blue-50">{t("Services")}</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-[200px] gap-3 p-4">
                  {servicesItems.map((item) => (
                    <ListItem key={item.title} title={t(item.title)} href={item.href} />
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>

            {/* Departments */}
            <NavigationMenuItem
              onPointerEnter={openDepartments}
              onPointerLeave={scheduleClose}
            >
              <button
                type="button"
                aria-expanded={departmentsOpen}
                aria-haspopup="true"
                aria-controls="departments-mega-menu"
                onClick={openDepartments}
                onFocus={openDepartments}
                className="group inline-flex h-9 w-max items-center justify-center rounded-lg bg-transparent px-2.5 py-1.5 text-sm font-medium text-zinc-800 outline-none transition-all hover:bg-blue-50 hover:text-[#1e40af] focus-visible:bg-blue-50 focus-visible:text-[#1e40af] focus-visible:ring-3 focus-visible:ring-[#1e40af]/25"
              >
                {t("Departments")}
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "ms-1 size-3 transition-transform duration-300",
                    departmentsOpen && "rotate-180",
                  )}
                />
              </button>
            </NavigationMenuItem>

            {/* News & Blogs */}
            <NavigationMenuItem onFocus={closeDepartments}>
              <NavigationMenuLink
                render={<Link href="/news" />}
                className={cn(navigationMenuTriggerStyle(), "bg-transparent text-zinc-800 font-medium hover:bg-blue-50 hover:text-[#1e40af] focus:bg-blue-50 focus:text-[#1e40af] data-[active]:bg-blue-50 data-[state=open]:bg-blue-50")}
              >
                {t("News & Blogs")}
              </NavigationMenuLink>
            </NavigationMenuItem>

            {/* Contact Us */}
            <NavigationMenuItem onFocus={closeDepartments}>
              <NavigationMenuLink
                render={<Link href="/contact" />}
                className={cn(navigationMenuTriggerStyle(), "bg-transparent text-zinc-800 font-medium hover:bg-blue-50 hover:text-[#1e40af] focus:bg-blue-50 focus:text-[#1e40af] data-[active]:bg-blue-50 data-[state=open]:bg-blue-50")}
              >
                {t("Contact Us")}
              </NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
        </div>

        {/* Right Actions & Mobile Menu */}
        <div className="flex flex-1 justify-end items-center gap-4">
          <div className="hidden sm:block" onFocus={closeDepartments}>
            <Link href="/appointment">
              <Button className="rounded-full bg-[#10b981] text-white hover:bg-[#1E40AF] font-semibold text-base px-8 py-6 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300">
                {t("Appointment")}
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Trigger */}
          <div className="lg:hidden">
            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-zinc-800"
                    aria-label={t("Open navigation menu")}
                  />
                }
              >
                <Menu className="w-8 h-8" />
              </SheetTrigger>
              <SheetContent side={direction === "rtl" ? "left" : "right"} className="w-[320px] overflow-y-auto border-none bg-white p-6 z-[100]">
                <div className="mt-8 flex flex-col gap-5">
                  <Link href="/" className="text-lg font-semibold text-zinc-800 hover:text-[#1e40af]">{t("Home")}</Link>
                  <Link href="/about/us" className="text-lg font-semibold text-zinc-800 hover:text-[#1e40af]">{t("About")}</Link>
                  <Link href="/services/hospital-services" className="text-lg font-semibold text-zinc-800 hover:text-[#1e40af]">{t("Services")}</Link>
                  <div>
                    <button
                      type="button"
                      aria-expanded={mobileDepartmentsOpen}
                      onClick={() => setMobileDepartmentsOpen((open) => !open)}
                      className="flex w-full items-center justify-between text-lg font-semibold text-zinc-800 outline-none transition-colors hover:text-[#1e40af] focus-visible:text-[#1e40af]"
                    >
                      {t("Departments")}
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "size-4 transition-transform duration-300",
                          mobileDepartmentsOpen && "rotate-180",
                        )}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {mobileDepartmentsOpen && (
                        <motion.div
                          initial={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          transition={{ duration: shouldReduceMotion ? 0.1 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="mt-4 grid gap-1 border-s-2 border-blue-100 ps-3">
                            {departmentsItems.map((item) => {
                              const Icon = item.icon

                              return (
                                <Link
                                  key={item.title}
                                  href={item.href}
                                  className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-blue-50 hover:text-[#1e40af]"
                                >
                                  <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
                                  {t(item.title)}
                                </Link>
                              )
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  <Link href="/news" className="text-lg font-semibold text-zinc-800 hover:text-[#1e40af]">{t("News & Blogs")}</Link>
                  <Link href="/contact" className="text-lg font-semibold text-zinc-800 hover:text-[#1e40af]">{t("Contact Us")}</Link>
                  <Link href="/appointment" className="mt-6">
                    <Button className="w-full rounded-full bg-[#10b981] text-white hover:bg-[#1E40AF] font-semibold py-6 text-base">
                      {t("Book Appointment")}
                    </Button>
                  </Link>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {departmentsOpen && (
          <div className="pointer-events-none absolute inset-x-0 top-full px-4 pt-3 md:px-8">
            <motion.div
              id="departments-mega-menu"
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -16, scale: 0.985, clipPath: "inset(0 0 100% 0 round 1rem)" }
              }
              animate={{ opacity: 1, y: 0, scale: 1, clipPath: "inset(0 0 0% 0 round 1rem)" }}
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -10, scale: 0.99, clipPath: "inset(0 0 100% 0 round 1rem)" }
              }
              transition={{ duration: shouldReduceMotion ? 0.1 : 0.36, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: "top center" }}
              onPointerEnter={cancelClose}
              onPointerLeave={scheduleClose}
              className="pointer-events-auto mx-auto grid max-w-7xl grid-cols-[minmax(0,1.6fr)_minmax(19rem,0.9fr)] gap-4 overflow-hidden rounded-2xl border border-white/80 bg-white/95 p-4 shadow-[0_24px_70px_-24px_rgba(15,23,42,0.45)] backdrop-blur-xl"
            >
              <div className="rounded-xl border border-slate-200 bg-white px-5 py-2">
                <div className="grid grid-cols-2">
                  {departmentsItems.map((item, index) => {
                    const Icon = item.icon

                    return (
                      <motion.div
                        key={item.title}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: shouldReduceMotion ? 0 : 0.28,
                          delay: shouldReduceMotion ? 0 : 0.06 + index * 0.025,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={cn(
                          index % 2 === 0 && "border-e border-slate-200 pe-6",
                          index % 2 === 1 && "ps-6",
                          index < departmentsItems.length - 2 && "border-b border-slate-200",
                        )}
                      >
                        <Link
                          href={item.href}
                          onClick={closeDepartments}
                          className="group grid min-w-0 grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-3 py-5 outline-none transition-colors duration-300 hover:bg-slate-50 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e40af]"
                        >
                          <span className="flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:bg-[#1e40af] group-hover:text-white">
                            <Icon aria-hidden="true" className="size-5" strokeWidth={1.8} />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[15px] font-semibold text-slate-900 transition-colors group-hover:text-[#1e40af]">
                              {t(item.title)}
                            </span>
                            <span className="mt-1 block line-clamp-2 text-sm leading-snug text-slate-500">
                              {t(item.description)}
                            </span>
                          </span>
                          <ArrowUpRight
                            aria-hidden="true"
                            className="size-4 -translate-x-1 text-slate-300 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:text-[#1e40af] group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:text-[#1e40af] group-focus-visible:opacity-100"
                          />
                        </Link>
                      </motion.div>
                    )
                  })}
                </div>

                <div className="flex justify-end border-t border-slate-200 px-3 py-3">
                  <Link
                    href="/departments"
                    onClick={closeDepartments}
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-[#1e40af] outline-none transition-colors hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-[#1e40af]"
                  >
                    {t("View all departments")}
                  </Link>
                </div>
              </div>

              <div className="group relative min-h-[24rem] overflow-hidden rounded-xl bg-slate-900">
                <Image
                  src="/images/specialties_consultation.png"
                  alt={t("Doctor consulting with a patient")}
                  fill
                  sizes="(min-width: 1024px) 34vw, 0px"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#102a43] via-[#102a43]/35 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-7 text-white">
                  <p className="max-w-sm text-xl font-semibold leading-snug">
                    {t("Trusted care, experienced specialists.")}
                  </p>
                  <Link
                    href="/appointment"
                    onClick={closeDepartments}
                    className="mt-5 inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-900 outline-none transition-all hover:bg-[#c3f0db] focus-visible:ring-3 focus-visible:ring-white/70"
                  >
                    <CalendarDays aria-hidden="true" className="size-4 text-[#1e40af]" />
                    {t("Book Appointment")}
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

const ListItem = React.forwardRef<
  React.ElementRef<"a">,
  React.ComponentPropsWithoutRef<"a">
>(({ className, title, children, href, ...props }, ref) => {
  return (
    <li>
      <NavigationMenuLink
        render={<Link href={href || "#"} />}
        ref={ref}
        className={cn(
          "block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground text-[#1e3a8a]",
          className
        )}
        {...props}
      >
        <div className="text-sm font-medium leading-none">{title}</div>
        {children && (
          <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
            {children}
          </p>
        )}
      </NavigationMenuLink>
    </li>
  )
})
ListItem.displayName = "ListItem"
