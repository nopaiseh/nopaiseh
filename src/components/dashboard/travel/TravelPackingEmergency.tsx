import { EmptyBlock } from "../shared/EmptyBlock";
import type { TravelPackingEmergencyData } from "./travelModel";

export function TravelPackingEmergency({
  data,
}: {
  data: TravelPackingEmergencyData;
}) {
  const empty =
    data.packing.length === 0 && data.emergency.length === 0;
  if (empty) {
    return (
      <EmptyBlock
        title={data.title}
        message={data.empty_text ?? "暂无行李与紧急联系人"}
      />
    );
  }

  return (
    <article className="u-stack" aria-label="行李与紧急">
      {data.title ? <h3 className="u-panel-title">{data.title}</h3> : null}

      {data.packing.length > 0 ? (
        <section aria-labelledby="travel-packing-h">
          <h4
            id="travel-packing-h"
            un-mt="1"
            un-mb="2"
            un-text="[0.9rem]"
            un-font="bold"
          >
            行李清单
          </h4>
          <ul un-list="none" un-m="0" un-p="0" un-grid="~" un-gap="1" un-mb="3">
            {data.packing.map((item, i) => (
              <li
                key={`${item.label}-${i}`}
                un-flex="~"
                un-items="center"
                un-gap="2"
                un-text={item.done ? "[0.9rem] np-muted" : "[0.9rem]"}
              >
                <span aria-hidden="true">{item.done ? "✓" : "○"}</span>
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {data.emergency.length > 0 ? (
        <section aria-labelledby="travel-emergency-h">
          <h4
            id="travel-emergency-h"
            un-mt="1"
            un-mb="2"
            un-text="[0.9rem]"
            un-font="bold"
          >
            紧急联系
          </h4>
          <ul un-list="none" un-m="0" un-p="0" un-grid="~" un-gap="2">
            {data.emergency.map((item, i) => (
              <li
                key={`${item.label}-${i}`}
                un-flex="~ col"
                un-items="start"
                un-sm="flex-row justify-between items-center"
                un-gap="3"
                un-py="2"
                un-px="3"
                un-bg="np-surface"
                un-border="~ solid np-line"
                un-rounded="np-sm"
              >
                <strong>{item.label}</strong>
                <span un-font="tabular-nums" un-text="[0.875rem] np-muted">
                  {item.phone}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
