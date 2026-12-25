import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, EnvelopeSimple, MapPin, Phone, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import { ContactFormClient } from '@/components/ContactFormClient'
import { buildPageMetadata } from '@/lib/seo'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildPageMetadata({
  title: 'Contact Nashivai Safaris · Arusha & USA Offices',
  description:
    'Speak directly with our safari specialists in Arusha, Tanzania or our Washington State US office via WhatsApp, phone, or email.',
  path: '/contact',
  image: '/media/posters/hero-serengeti.webp',
})

export default async function ContactPage() {
  const { contact } = await getCatalogue()

  return (
    <div className="mx-auto max-w-[1320px] px-5 pt-5 pb-10 sm:px-8 lg:flex lg:min-h-[calc(100dvh-76px)] lg:flex-col lg:justify-center lg:px-10 lg:py-5">
      {/* Compact Header Row */}
      <div className="flex flex-col justify-between gap-2 border-b border-[rgba(43,41,38,0.12)] pb-3 lg:flex-row lg:items-end">
        <h1 className="font-editorial text-[32px] font-light leading-none text-[#262421] sm:text-[38px]">
          Contact Us
        </h1>
        <p className="text-[13.5px] font-light text-[#5E5850]">
          Arusha, Tanzania &amp; Washington State, USA.
        </p>
      </div>

      {/* Main Above-the-Fold 2-Column Workspace */}
      <div className="mt-5 grid items-start gap-7 lg:grid-cols-12 lg:gap-10">
        {/* Left Editorial Office Details */}
        <div className="min-w-0 space-y-6 lg:col-span-5">
          <div>
            <h2 className="font-editorial text-[26px] font-light leading-tight text-[#262421]">
              Nashivai Headquarters
            </h2>
            <div className="mt-3.5 space-y-2.5 text-[14px] font-light text-[#5E5850]">
              <div className="flex items-start gap-2.5">
                <MapPin size={16} weight="light" className="mt-0.5 shrink-0 text-[#B87352]" />
                <span>{contact.address}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone size={16} weight="light" className="mt-0.5 shrink-0 text-[#B87352]" />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 tabular-nums">
                  <a
                    href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                    className="text-[#262421] hover:text-[#B87352]"
                  >
                    {contact.phone}
                  </a>
                  {contact.officePhone && (
                    <>
                      <span className="text-[#C8C1B6]">·</span>
                      <a
                        href={`tel:${contact.officePhone.replace(/\s+/g, '')}`}
                        className="text-[#5E5850] hover:text-[#B87352]"
                      >
                        {contact.officePhone}
                      </a>
                    </>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <EnvelopeSimple size={16} weight="light" className="shrink-0 text-[#B87352]" />
                <a href={`mailto:${contact.email}`} className="text-[#262421] hover:text-[#B87352]">
                  {contact.email}
                </a>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <a
                href={`https://wa.me/${contact.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="tactile inline-flex items-center gap-2 rounded-[3px] bg-[#B87352] px-4 py-2.5 text-[13px] text-white hover:bg-[#9F5F41]"
              >
                <WhatsappLogo size={16} />
                WhatsApp Nashivai
              </a>
              <Link
                href="/plan"
                className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-4 py-2.5 text-[13px] text-[#262421] hover:border-[#B87352]"
              >
                Plan your trip
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="border-t border-[rgba(43,41,38,0.12)] pt-5">
            <h2 className="font-editorial text-[24px] font-light leading-tight text-[#262421]">
              North America Office
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] font-light">
              <span className="text-[#5E5850]">{contact.usOffice}</span>
              <span className="text-[#C8C1B6]">·</span>
              <span className="tabular-nums text-[#262421]">{contact.usPhone}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 border-t border-[rgba(43,41,38,0.12)] pt-4 text-[13px] font-light text-[#5E5850]">
            {contact.instagram && (
              <a
                href={contact.instagram}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#B87352]"
              >
                Instagram
              </a>
            )}
            {contact.linkedin && (
              <a
                href={contact.linkedin}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#B87352]"
              >
                LinkedIn
              </a>
            )}
            {contact.tripadvisor && (
              <a
                href={contact.tripadvisor}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#B87352]"
              >
                TripAdvisor
              </a>
            )}
          </div>
        </div>

        {/* Right Direct Form */}
        <div className="min-w-0 lg:col-span-7">
          <ContactFormClient contact={contact} />
        </div>
      </div>
    </div>
  )
}
