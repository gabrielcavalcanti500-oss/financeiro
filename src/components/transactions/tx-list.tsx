import { TxMobileList } from "./tx-mobile-list";
import { TxTable } from "./tx-table";
import { groupByDay, type TxRow } from "./tx-model";

/** Celular e tablet: lista por dia. Tela grande: tabela. */
export function TxList({ items, today }: { items: TxRow[]; today: string }) {
    return (
        <>
            <div className="xl:hidden">
                <TxMobileList groups={groupByDay(items)} today={today} />
            </div>
            <div className="hidden xl:block">
                <TxTable items={items} today={today} />
            </div>
        </>
    );
}
