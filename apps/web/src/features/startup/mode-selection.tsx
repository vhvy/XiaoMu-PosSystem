import { Link } from "@tanstack/react-router";
import { ChevronRight, PanelsTopLeft } from "lucide-react";
import register from "./assets/register.svg";
import dashboard from "./assets/dashboard.svg";

const modes = [
  {
    title: "收银端",
    features: ["扫码收银", "挂单取单", "会员结算"],
    illustration: register,
    to: "/pos/login",
  },
  {
    title: "管理端",
    features: ["商品管理", "库存盘点", "销售报表"],
    illustration: dashboard,
    to: "/admin/login",
  },
] as const;

export const ModeSelection = () => {
  return (
    <div className="grid min-h-full place-items-center p-8">
      <section
        aria-labelledby="mode-title"
        className="w-full max-w-3xl overflow-hidden rounded-lg border border-frame bg-background shadow-lg shadow-frame/15"
      >
        <h1
          id="mode-title"
          className="flex h-panel-title items-center gap-2 bg-panel-title px-3 text-sm font-semibold text-panel-title-foreground"
        >
          <PanelsTopLeft aria-hidden className="size-4" />
          选择工作模式
        </h1>

        <nav
          aria-labelledby="mode-title"
          className="grid grid-cols-2 gap-5 p-6"
        >
          {modes.map(({ title, features, illustration, to }) => (
            <Link
              key={to}
              to={to}
              className="group relative flex flex-col items-center rounded-lg border border-input bg-card px-5 pt-8 pb-7 text-card-foreground transition-colors outline-none hover:border-primary hover:bg-row-selected focus-visible:border-ring focus-visible:bg-row-selected focus-visible:ring-1 focus-visible:ring-ring active:bg-accent"
            >
              <img
                src={illustration}
                alt=""
                draggable={false}
                className="mb-5 w-40 shrink-0"
              />
              <span className="flex flex-col items-center gap-2">
                <span className="text-2xl font-semibold group-hover:text-primary group-focus-visible:text-primary">
                  {title}
                </span>
                <span className="text-sm leading-5 text-muted-foreground">
                  {features.map((feature, i) => (
                    <span key={feature} className="inline-block">
                      {feature}
                      {i < features.length - 1 && "、"}
                    </span>
                  ))}
                </span>
              </span>
              <ChevronRight
                aria-hidden
                className="absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted-foreground group-hover:text-primary group-focus-visible:text-primary"
              />
            </Link>
          ))}
        </nav>
      </section>
    </div>
  );
};
