import Link from 'next/link'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react/dist/ssr'

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-[600px] flex-col items-center justify-center px-6 text-center">
      <div className="text-[12.5px] font-light tracking-[0.06em] text-[#867E74]">404</div>
      <h1 className="mt-3 font-editorial text-[40px] font-light leading-[1.1] text-[#262421] sm:text-[50px]">
        This track has wandered off the map
      </h1>
      <p className="mt-4 text-[15px] font-light leading-relaxed text-[#5E5850]">
        The safari, reserve guide, or journal story you were looking for could not be found.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="tactile inline-flex items-center gap-2 rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] text-white hover:bg-[#9F5F41]"
        >
          <ArrowLeft size={14} />
          Return home
        </Link>
        <Link
          href="/safaris"
          className="tactile inline-flex items-center gap-2 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-5 py-2.5 text-[13.5px] text-[#262421] hover:border-[#B87352]"
        >
          Explore safaris
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  )
}
