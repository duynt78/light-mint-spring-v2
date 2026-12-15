import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { StudyCode } from "@/components/study-code";
import { StudyDeploy } from "@/components/study-deploy";
import { StudyNoCode } from "@/components/study-nocode";
import { StudyDuable } from "@/components/study-duable";
import { StudyLessons } from "@/components/study-lessons";
import { StudyMnemonic } from "@/components/study-mnemonic";
import { StudyPluzzle } from "@/components/study-pluzzle";
import { StudyToolhex } from "@/components/study-toolhex";
import { StudyVanity } from "@/components/study-vanity";
import { GroupChat } from "@/components/group-chat";
import { PassGate } from "@/components/pass-gate";

export const Route = createFileRoute("/learn")({ component: ResearchPage });

const TOOLHEX2_URL = "https://bitcoin-tool-dechex.vercel.app";

const TABS = [
  { id: "study", label: "Học tập" },
  { id: "code", label: "Code" },
  { id: "deploy", label: "Deploy" },
  { id: "nocode", label: "No code" },
  { id: "duable", label: "Duable" },
  { id: "vanity", label: "Tạo địa chỉ Bitcoin yêu thích" },
  { id: "wallet", label: "Tạo Ví bí mật" },
  { id: "pluzzle", label: "Pluzzle" },
  { id: "discuss", label: "Thảo luận" },
  { id: "sosanh", label: "sosanh" },
  { id: "toolhex", label: "Toolhex" },
  { id: "toolhex2", label: "toolhex2" },
] as const;

type Tab = (typeof TABS)[number]["id"];

function ResearchPage() {
  const [tab, setTab] = useState<Tab>("study");
  return (
    <div>
      <p className="text-xs text-subtle">Phòng nghiên cứu</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Nghiên cứu</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Các phần để học. Không lấy ví hay địa chỉ của ai. Khóa và cụm từ chỉ được tạo mới trên máy bạn.
      </p>
      <div className="mt-4 flex gap-1 overflow-x-auto" role="tablist" aria-label="Nghiên cứu">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={
              tab === item.id
                ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm text-fg"
                : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted hover:text-fg"
            }
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {tab === "study" ? <StudyLessons /> : null}
        {tab === "code" ? <StudyCode /> : null}
        {tab === "deploy" ? <StudyDeploy /> : null}
        {tab === "nocode" ? <StudyNoCode /> : null}
        {tab === "duable" ? <StudyDuable /> : null}
        {tab === "vanity" ? <StudyVanity /> : null}
        {tab === "wallet" ? <StudyMnemonic /> : null}
        {tab === "pluzzle" ? <StudyPluzzle /> : null}
        {tab === "discuss" ? <GroupChat /> : null}
        {tab === "sosanh" ? (
          <PassGate title="sosanh">
            <iframe title="sosanh" src="https://dutunadecimalv24random.vercel.app" className="h-[calc(100dvh-12rem)] w-full rounded-xl border border-border bg-bg" />
          </PassGate>
        ) : null}
        {tab === "toolhex" ? <StudyToolhex /> : null}
        {tab === "toolhex2" ? (
          <div>
            <div className="mb-2 flex justify-end">
              <a
                href={TOOLHEX2_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center rounded-md border border-border px-3 text-xs"
              >
                Mở toàn màn hình
              </a>
            </div>
            <iframe title="toolhex2" src={TOOLHEX2_URL} className="h-[calc(100dvh-12rem)] w-full rounded-xl border border-border bg-bg" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
