import { useState } from 'react';
import { Link, Outlet } from 'react-router';
import { SessionAccess } from '@/routes/SessionAccess';
import { Logo } from '@/shared/ui';
import { PrototypeBanner } from './PrototypeBanner';

export function AuthLayout() {
  const [finishingSignup, setFinishingSignup] = useState(false);
  return (
    <SessionAccess finishingSignup={finishingSignup}>
      <div className="flex min-h-dvh flex-col">
        <PrototypeBanner dark />
        <div className="flex flex-1 flex-col lg:flex-row">
          <section
            aria-label="О сервисе"
            className="relative isolate overflow-hidden bg-night text-canvas lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[43%] lg:flex-col"
          >
            <div aria-hidden="true" className="editorial-graphic absolute inset-0 -z-10" />
            <div className="flex h-full w-full flex-col px-5 py-5 sm:px-10 lg:p-12 xl:p-16">
              <Link to="/prototype" aria-label="FitnessConnect">
                <Logo inverse />
              </Link>
              <div className="hidden flex-1 flex-col justify-center lg:flex">
                <p className="mb-6 h-px w-14 bg-accent" aria-hidden="true" />
                <p className="max-w-[11ch] text-[clamp(2.75rem,5.4vw,6rem)] leading-none font-extrabold tracking-editorial">
                  Кабинет клиента и тренера
                </p>
                <p className="mt-7 max-w-[30ch] leading-relaxed text-on-night-muted">
                  Замеры и динамика, обратная связь по отчётам и план питания в одном кабинете.
                </p>
              </div>
            </div>
          </section>
          <main className="flex min-w-0 flex-1 justify-center bg-canvas px-4 py-8 sm:px-8 lg:items-center lg:py-14">
            <div className="editorial-panel w-full max-w-[580px] self-start p-5 sm:p-9 lg:self-auto">
              <Outlet context={setFinishingSignup} />
              <p className="mt-6 text-xs leading-relaxed text-ink-muted">
                Учебная версия. Используйте вымышленные контакты и замеры.
              </p>
            </div>
          </main>
        </div>
      </div>
    </SessionAccess>
  );
}
