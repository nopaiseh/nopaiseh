import type { DashboardReadResult } from "@/lib/dashboard/types";
import { BlockRenderer } from "./shared/BlockRenderer";
import { BankSection } from "./bank/BankSection";
import { CpfSection } from "./cpf/CpfSection";
import { SubscriptionSection } from "./subscription/SubscriptionSection";
import { TravelSection } from "./travel/TravelSection";
import { mergeSectionBlocks } from "./shared/boardSummary";
import { parseBankModel } from "./bank/parseBankModel";
import { parseCpfModel } from "./cpf/parseCpfModel";
import { parseSubscriptionModel } from "./subscription/parseSubscriptionModel";
import { parseTravelModel } from "./travel/parseTravelModel";
import {
  PAGE_EMPTY_TEXT,
  categoryLabel,
  isBankCategory,
  isPinnedCategory,
  isSubscriptionCategory,
  isTravelCategory,
} from "./shared/labels";
import {
  isDashboardEmpty,
  sortBlocksForView,
  sortSectionsForView,
} from "./shared/sortSections";

export function DashboardView({
  data,
  sampleMode = false,
}: {
  data: DashboardReadResult;
  /** 仅截图 / 故事夹具为 true；生产页永不传。只控制横幅/chip，不注入示例金额。 */
  sampleMode?: boolean;
}) {
  const sections = sortSectionsForView(data.sections);
  const empty = isDashboardEmpty(data.headline, data.sections);
  const cpfSections = sections.filter((s) => isPinnedCategory(s.category));
  const bankSections = sections.filter((s) => isBankCategory(s.category));
  const travelSections = sections.filter((s) => isTravelCategory(s.category));
  const subscriptionSections = sections.filter((s) =>
    isSubscriptionCategory(s.category),
  );
  const otherSections = sections.filter(
    (s) =>
      !isPinnedCategory(s.category) &&
      !isBankCategory(s.category) &&
      !isTravelCategory(s.category) &&
      !isSubscriptionCategory(s.category),
  );
  // Merge partitions so keyed blocks are visible across agents.
  const mergedCpf = mergeSectionBlocks(cpfSections);
  const mergedBank = mergeSectionBlocks(bankSections);
  const mergedTravel = mergeSectionBlocks(travelSections);
  const mergedSubscription = mergeSectionBlocks(subscriptionSections);

  return (
    <div className={"np-dash"}>
      {sampleMode &&
      !mergedBank &&
      !mergedTravel &&
      !mergedSubscription ? (
        <div className={"banner"} role="note">
          <b>示例数据</b>
          此页所有数字、日期均为设计稿占位，不是真实数据。
        </div>
      ) : null}

      {empty ? (
        <div className={"np-dashPageEmpty"} role="status">
          <p>{PAGE_EMPTY_TEXT}</p>
        </div>
      ) : (
        <>
          {mergedCpf ? (
            <CpfSection
              key={mergedCpf.id}
              model={parseCpfModel(mergedCpf, data.headline)}
              sampleMode={sampleMode}
            />
          ) : null}
          {mergedBank ? (
            <BankSection
              key={mergedBank.id}
              model={parseBankModel(mergedBank)}
              sampleMode={sampleMode}
            />
          ) : null}
          {mergedTravel ? (
            <TravelSection
              key={mergedTravel.id}
              model={parseTravelModel(mergedTravel)}
              sampleMode={sampleMode}
            />
          ) : null}
          {mergedSubscription ? (
            <SubscriptionSection
              key={mergedSubscription.id}
              model={parseSubscriptionModel(mergedSubscription)}
              sampleMode={sampleMode}
            />
          ) : null}
          {otherSections.map((section) => {
            const blocks = sortBlocksForView(section.blocks);
            if (blocks.length === 0) return null;
            return (
              <section
                key={section.id}
                className={"np-dashSection"}
                aria-labelledby={`dash-sec-${section.id}`}
              >
                <header className={"np-sectionHead np-dashSectionHead"}>
                  <h2 id={`dash-sec-${section.id}`}>
                    {categoryLabel(section.category)}
                  </h2>
                </header>
                <div className={"np-dashBlocks"}>
                  {blocks.map((block) => (
                    <BlockRenderer key={block.id} block={block} />
                  ))}
                </div>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
