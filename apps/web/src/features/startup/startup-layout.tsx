import { useEffect, useState, type ReactNode } from "react";
import { AppShell } from "#comp/layout/app-shell.tsx";
import { ServerStatus } from "#feat/connection/server-status.tsx";

interface StartupLayoutProps {
  children: ReactNode;
  showConnection: boolean;
}

function formatLocalDateTime(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  return `${day} ${time}`;
}

function Clock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <time className="tabular-nums" dateTime={now.toISOString()}>
      {formatLocalDateTime(now)}
    </time>
  );
}

export const StartupLayout = ({ children, showConnection }: StartupLayoutProps) => {
  return (
    <AppShell
      titleBar={{ storeName: "欢欢便利店" }}
      statusBar={{
        right: (
          <>
            {showConnection && <ServerStatus />}
            <Clock />
          </>
        )
      }}
    >
      {children}
    </AppShell>
  );
};
