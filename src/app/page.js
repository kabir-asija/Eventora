import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Ticket,
  Users,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

import AuthControls from "@/components/auth/auth-controls";

const features = [
  {
    icon: CalendarDays,
    title: "Create Events",
    description:
      "Create and publish professional event pages in just a few minutes.",
  },
  {
    icon: Ticket,
    title: "Easy Registration",
    description:
      "Collect registrations and manage ticket categories effortlessly.",
  },
  {
    icon: Users,
    title: "Manage Attendees",
    description:
      "Keep track of participants, registrations, and event capacity.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <CalendarDays size={20} />
            </div>
            <span className="text-xl font-bold tracking-tight">Eventora</span>
          </Link>

          <div className="flex items-center gap-6">
            <Link
              href="#features"
              className="hidden text-sm font-medium text-slate-600 hover:text-indigo-600 sm:block"
            >
              Features
            </Link>
            <Link
              href="#auth"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700"
            >
              Get Started
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-indigo-100/70 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-purple-100/70 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-6 py-24 lg:grid-cols-2 lg:py-32">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700">
              <Sparkles size={16} />
              Everything your events need
            </div>

            <h1 className="max-w-2xl text-5xl font-bold leading-tight tracking-tight sm:text-6xl">
              Create events.
              <span className="block text-indigo-600" id="auth">
                Bring people together.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
              The all-in-one platform to create beautiful event pages, manage
              registrations, and bring your events to life.
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <AuthControls />

              <Link
                href="#features"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Explore features
                <ArrowRight size={18} />
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-5 text-sm text-slate-500">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-green-600" />
                Simple event creation
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-green-600" />
                Easy registration
              </span>
            </div>
          </div>

          {/* Dashboard preview */}
          <div className="relative">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl shadow-indigo-100/60 sm:p-7">
              <div className="flex items-center justify-between border-b border-slate-100 pb-5">
                <div>
                  <p className="text-sm text-slate-500">
                    Organization dashboard
                  </p>
                  <h3 className="mt-1 text-xl font-bold">Your Events</h3>
                </div>
                <div className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
                  + New Event
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-indigo-50 p-5">
                  <CalendarDays className="text-indigo-600" size={24} />
                  <p className="mt-4 text-3xl font-bold">12</p>
                  <p className="mt-1 text-sm text-slate-500">Total Events</p>
                </div>

                <div className="rounded-xl bg-purple-50 p-5">
                  <Users className="text-purple-600" size={24} />
                  <p className="mt-4 text-3xl font-bold">248</p>
                  <p className="mt-1 text-sm text-slate-500">Registrations</p>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <p className="font-semibold">Recent events</p>

                {[
                  ["Tech Conference 2026", "Published"],
                  ["Design Meetup", "Draft"],
                  ["Startup Networking", "Published"],
                ].map(([name, status]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-slate-100 p-2">
                        <CalendarDays size={19} />
                      </div>
                      <span className="text-sm font-medium">{name}</span>
                    </div>
                    <span className="text-xs font-medium text-indigo-600">
                      {status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="absolute -bottom-6 -left-6 hidden rounded-xl border border-slate-200 bg-white p-4 shadow-xl sm:block">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-green-100 p-2 text-green-700">
                  <CheckCircle2 size={22} />
                </div>
                <div>
                  <p className="text-sm font-bold">Registration received!</p>
                  <p className="text-xs text-slate-500">
                    Your event is growing.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="border-t border-slate-100 bg-slate-50 py-24"
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-semibold text-indigo-600">
              EVERYTHING IN ONE PLACE
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need to run successful events
            </h2>
            <p className="mt-4 text-slate-600">
              From the first invitation to the final attendee, Eventora makes
              event management simpler.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-slate-200 bg-white p-8 transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="inline-flex rounded-xl bg-indigo-50 p-3 text-indigo-600">
                    <Icon size={25} />
                  </div>

                  <h3 className="mt-6 text-xl font-bold">{feature.title}</h3>

                  <p className="mt-3 leading-7 text-slate-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-indigo-600 px-6 py-20 text-center text-white">
        <h2 className="text-3xl font-bold sm:text-4xl">
          Ready to create your next event?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-indigo-100">
          Get started with Eventora and make your next event unforgettable.
        </p>
        <div className="mt-8 flex justify-center"></div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-6 py-7">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="font-bold">Eventora</p>
          <p className="text-sm text-slate-500">
            © 2026 Eventora. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
