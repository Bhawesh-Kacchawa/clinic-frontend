import Link from "next/link";
import { PatientQueue } from "@/components/PatientQueue";
import { Icon } from "@/components/dashboard/icons";
import { ScreenActions, ScreenClock } from "@/components/dashboard/ScreenControls";
import { PageContainer, PageHeader } from "@/components/dashboard/ui/PageHeader";

export function PatientDisplay({ screen = false }: { screen?: boolean }) {
  if (screen) {
    // Waiting-room TV: full height, large type, no dashboard chrome.
    return (
      <main className="flex min-h-screen flex-col bg-slate-50 px-6 py-6 lg:h-screen xl:px-10 xl:py-8">
        <header className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-700 text-white shadow-sm">
              <Icon name="tooth" className="h-8 w-8" />
            </span>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900 xl:text-4xl">
                Today&apos;s queue
              </h1>
              <p className="mt-1 text-base text-slate-500 xl:text-lg">
                Please watch for your token number to be called.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <ScreenActions />
            <ScreenClock />
          </div>
        </header>
        <div className="mt-6 flex flex-col lg:min-h-0 lg:flex-1">
          <PatientQueue followServing />
        </div>
      </main>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="Patient display"
        description="A preview of what patients see. Open the waiting-room screen on a TV or tablet in the waiting area."
        actions={
          <Link
            href="/dashboard/patient-display/screen"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-700 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-cyan-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2"
          >
            <Icon name="monitor" className="h-4 w-4" />
            Open waiting room screen
          </Link>
        }
      />
      <PatientQueue />
    </PageContainer>
  );
}
