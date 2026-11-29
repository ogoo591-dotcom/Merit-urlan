"use client";

import { ChevronDown, ChevronRight, Eye, EyeOff, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { Fragment, useState, useTransition } from "react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CategoryDialog } from "@/features/admin/components/category-dialog";
import { cardClass } from "@/features/admin/components/ui";
import { cn } from "@/lib/utils";
import { deleteCategoryAction, setCategoryActiveAction } from "@/server/services/catalog/admin-actions";
import type { AdminCategoryNode, OriginOption, ProductType } from "@/types/catalog";

const rowGrid = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_56px_96px_36px]";

// Ангиллын мод: мөр бүрийн «⋯» цэс (засах, дэд нэмэх, нуух/харуулах, устгах). Утасны дэд ангилал Хятад/Турк бүлгээр.
export function CategoryTree({ type, nodes, origins }: { type: ProductType; nodes: AdminCategoryNode[]; origins: OriginOption[] }) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const parents = nodes.map(({ id, name }) => ({ id, name }));
  const run = (work: () => Promise<void>) => startTransition(work);

  const toggle = (id: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  if (!nodes.length) {
    return (
      <div className={`${cardClass} mt-4 py-14 text-center text-[12px] text-[#7a6b63]`}>
        Ангилал алга. «Шинэ ангилал» товчоор нэмнэ үү.
      </div>
    );
  }

  const row = (node: AdminCategoryNode, parent?: AdminCategoryNode) => {
    const isOpen = !collapsed.has(node.id);
    return (
      <CategoryRow
        key={node.id}
        type={type}
        node={node}
        parent={parent}
        parents={parents}
        origins={origins}
        expanded={node.children.length ? isOpen : undefined}
        pending={pending}
        onToggle={() => toggle(node.id)}
        run={run}
      />
    );
  };

  return (
    <div className={`${cardClass} mt-4 overflow-hidden p-0`}>
      <div className={`${rowGrid} hidden border-b border-[#f1ebe5] px-4 py-3 text-[11px] font-medium text-[#9c8c84] sm:grid`}>
        <span>Нэр</span>
        <span className="text-right">Бараа</span>
        <span>Төлөв</span>
        <span />
      </div>
      <ul className="divide-y divide-[#f1ebe5]">
        {nodes.map((top) => (
          <Fragment key={top.id}>
            {row(top)}
            {top.children.length && !collapsed.has(top.id)
              ? childGroups(top.children).map(({ origin, items }) => (
                  <Fragment key={origin ?? "none"}>
                    {origin !== undefined ? (
                      <li className="bg-[#fcfaf8] py-1.5 pl-10 text-[10px] font-semibold tracking-[0.14em] text-[#b3a69e] uppercase">
                        {origin ?? "Бусад"}
                      </li>
                    ) : null}
                    {items.map((child) => row(child, top))}
                  </Fragment>
                ))
              : null}
          </Fragment>
        ))}
      </ul>
    </div>
  );
}

// Гарал үүсэлтэй дэд ангилал байвал гарал үүслээр (md_origin.position), сүүлд нь «Бусад» гэж бүлэглэнэ.
function childGroups(children: AdminCategoryNode[]): Array<{ origin?: string | null; items: AdminCategoryNode[] }> {
  if (!children.some((child) => child.origin)) return [{ items: children }];
  const origins = [...new Map(children.flatMap((child) => (child.origin ? [[child.origin.id, child.origin] as const] : []))).values()];
  return [
    ...origins.sort((a, b) => a.position - b.position).map((origin) => ({ origin: origin.name, items: children.filter((child) => child.origin?.id === origin.id) })),
    { origin: null, items: children.filter((child) => !child.origin) },
  ].filter((group) => group.items.length);
}

function CategoryRow({
  type,
  node,
  parent,
  parents,
  origins,
  expanded,
  pending,
  onToggle,
  run,
}: {
  type: ProductType;
  node: AdminCategoryNode;
  parent?: AdminCategoryNode;
  parents: Array<{ id: string; name: string }>;
  origins: OriginOption[];
  expanded?: boolean;
  pending: boolean;
  onToggle: () => void;
  run: (work: () => Promise<void>) => void;
}) {
  const [dialog, setDialog] = useState<"edit" | "child" | "delete" | null>(null);
  const blocked = node.children.length
    ? `${node.children.length} дэд ангилалтай тул устгах боломжгүй.`
    : node.productCount
      ? `${node.productCount} бараатай тул устгах боломжгүй. Нууж болно.`
      : node.linkedCount
        ? "Устгасан бараанд холбоотой тул устгах боломжгүй. Нууж болно."
        : null;

  return (
    <li className={cn(rowGrid, "px-4 py-2.5 text-[12px]", !node.isActive && "bg-[#fbf8f6]")}>
      <div className={cn("flex min-w-0 items-center gap-1.5", parent && "pl-6")}>
        {expanded !== undefined ? (
          <button type="button" onClick={onToggle} aria-label={expanded ? "Хураах" : "Дэлгэх"} aria-expanded={expanded} className="text-[#9c8c84] hover:text-[#2f2420]">
            {expanded ? <ChevronDown aria-hidden className="size-4" /> : <ChevronRight aria-hidden className="size-4" />}
          </button>
        ) : (
          <span aria-hidden className={cn("w-4 shrink-0 text-center", parent ? "text-[#d6cbc3]" : "")}>
            {parent ? "└" : ""}
          </span>
        )}
        <span className={cn("truncate", parent ? "text-[#4a3b35]" : "font-semibold", !node.isActive && "text-[#9c8c84]")}>{node.name}</span>
        <span className="text-[11px] text-[#9c8c84] sm:hidden">· {node.productCount}</span>
      </div>

      <span className="hidden text-right tabular-nums sm:block">{node.productCount}</span>

      <span
        className={cn(
          "hidden w-fit rounded-full px-2.5 py-1 text-[10px] font-semibold sm:inline-flex",
          node.isActive ? "bg-[#e3f2e6] text-[#2e7a43]" : "bg-[#efe9e4] text-[#7a6b63]",
        )}
      >
        {node.isActive ? "Идэвхтэй" : "Нуусан"}
      </span>

      <div className="flex justify-end">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${node.name} — үйлдэл`} disabled={pending} />}>
            <MoreHorizontal aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52 text-[12px]">
            <DropdownMenuItem onClick={() => setDialog("edit")}>
              <Pencil aria-hidden /> Засах
            </DropdownMenuItem>
            {!parent ? (
              <DropdownMenuItem onClick={() => setDialog("child")}>
                <Plus aria-hidden /> Дэд ангилал нэмэх
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem onClick={() => run(() => setCategoryActiveAction(node.id, !node.isActive))}>
              {node.isActive ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
              {node.isActive ? "Дэлгүүрээс нуух" : "Дэлгүүрт харуулах"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem variant="destructive" disabled={!!blocked} onClick={() => setDialog("delete")}>
                <Trash2 aria-hidden /> Устгах
              </DropdownMenuItem>
              {blocked ? <DropdownMenuLabel className="max-w-56 pt-0 text-[11px] leading-snug font-normal text-[#9c8c84]">{blocked}</DropdownMenuLabel> : null}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Цонхнууд цэснээс гадна: цэс хаагдахад unmount болохгүй. */}
      <CategoryDialog type={type} parents={parents} origins={origins} category={node} open={dialog === "edit"} onOpenChange={(open) => setDialog(open ? "edit" : null)} />
      {!parent ? (
        <CategoryDialog type={type} parents={parents} origins={origins} defaultParentId={node.id} open={dialog === "child"} onOpenChange={(open) => setDialog(open ? "child" : null)} />
      ) : null}
      {!blocked ? (
        <ConfirmDialog
          title="Ангилал устгах уу?"
          description={`«${node.name}» ангиллыг устгана. Буцаах боломжгүй.`}
          action={deleteCategoryAction}
          fields={{ id: node.id }}
          open={dialog === "delete"}
          onOpenChange={(open) => setDialog(open ? "delete" : null)}
        />
      ) : null}
    </li>
  );
}
