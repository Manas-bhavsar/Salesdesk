import { useState, useMemo } from "react"
import { useItemsStore } from "@/store/useItemsStore"
import { useStoreConfig } from "@/store/useStoreConfig"
import { useSalesStore } from "@/store/useSalesStore"
import { AddItemForm } from "./AddItemForm"
import { EditItemModal } from "./EditItemModal"
import { ImportExcelModal } from "@/components/import/ImportExcelModal"
import { exportItemsCatalog } from "@/lib/exportExcel"
import { useToast } from "@/components/ui/Toast"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatCurrency } from "@/lib/calculations"
import { getCategoryColor } from "@/lib/utils"
import { Trash2, Download, Upload, Plus, Package, Pencil, CalendarRange, X, Package2, ShoppingCart, Activity } from "lucide-react"
import { Item } from "@/types"

export function CatalogManager() {
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const { items, deleteItem, setItems } = useItemsStore()
  const sales = useSalesStore(state => state.sales)
  const currency = useStoreConfig(state => state.config.currency)
  const categories = useStoreConfig(state => state.config.categories)
  const { toast } = useToast()

  const hasDateFilter = Boolean(dateFrom || dateTo)

  const unitsSoldByItem = useMemo(() => {
    const map = new Map<string, number>()
    sales.forEach((sale) => {
      if (dateFrom && sale.date < dateFrom) return
      if (dateTo && sale.date > dateTo) return
      const lines = sale.lineItems?.length ? sale.lineItems : [{ itemId: sale.itemId, qty: 1 }]
      lines.forEach((line) => {
        map.set(line.itemId, (map.get(line.itemId) ?? 0) + line.qty)
      })
    })
    return map
  }, [sales, dateFrom, dateTo])

  const totalUnitsSold = useMemo(() =>
    Array.from(unitsSoldByItem.values()).reduce((sum, n) => sum + n, 0),
    [unitsSoldByItem]
  )

  const itemsWithSales = useMemo(() =>
    items.filter((item) => (unitsSoldByItem.get(item.id) ?? 0) > 0).length,
    [items, unitsSoldByItem]
  )

  const handleExport = async () => {
    if (items.length === 0) return
    try {
      await exportItemsCatalog(items, currency)
      toast("Catalog exported to Excel")
    } catch (error) {
      console.error("Catalog export failed:", error)
      toast("Failed to export catalog", "error")
    }
  }

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this item? This will not affect past sales records.")) {
      deleteItem(id)
      toast("Item deleted successfully")
    }
  }

  const handleEdit = (item: Item) => {
    setEditingItem(item)
    setEditModalOpen(true)
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">

      {/* Hero header */}
      <div className="rounded-[1.75rem] border border-border/50 bg-gradient-to-br from-card via-card to-surface/90 p-5 shadow-lg shadow-black/10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-primary">
              <Package2 className="h-3.5 w-3.5" />
              Inventory
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl font-heading font-bold tracking-tight sm:text-3xl">Catalog</h1>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Manage your products, track units sold, and keep cost prices up to date.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setImportModalOpen(true)} className="border-border/60 bg-background/40">
              <Upload className="h-4 w-4" />
              Import
            </Button>
            <Button variant="outline" onClick={handleExport} disabled={items.length === 0} className="border-border/60 bg-background/40">
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button
              onClick={() => setShowAddForm(!showAddForm)}
              variant={showAddForm ? "secondary" : "default"}
              className={showAddForm ? "" : "shadow-lg shadow-primary/20 hover:shadow-primary/40"}
            >
              <Plus className={`h-4 w-4 transition-transform duration-200 ${showAddForm ? "rotate-45" : ""}`} />
              {showAddForm ? "Cancel" : "Add item"}
            </Button>
          </div>
        </div>
      </div>

      {/* Add form */}
      {showAddForm && (
        <div className="animate-in slide-in-from-top-4 fade-in duration-300">
          <AddItemForm onSuccess={() => {
            setShowAddForm(false)
            toast("Item added to catalog")
          }} />
        </div>
      )}

      {/* Filter + Stats row */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">

        {/* Date filter */}
        <div className="rounded-2xl border border-border/50 bg-card/80 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-primary/12 p-2 text-primary">
              <CalendarRange className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-heading font-semibold">Units sold range</p>
              <p className="text-xs text-muted-foreground">Filter the units sold column by date.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">From</Label>
              <div className="relative">
                <CalendarRange className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-10 rounded-xl border-border/60 bg-background/50 pl-9"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">To</Label>
              <div className="relative">
                <CalendarRange className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-10 rounded-xl border-border/60 bg-background/50 pl-9"
                />
              </div>
            </div>
          </div>
          {hasDateFilter ? (
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-primary/80">
                {dateFrom && dateTo
                  ? `${dateFrom} → ${dateTo}`
                  : dateFrom
                    ? `From ${dateFrom}`
                    : `Up to ${dateTo}`}
              </p>
              <button
                type="button"
                onClick={() => { setDateFrom(""); setDateTo("") }}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground">Showing all-time units sold.</p>
          )}
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-2xl border border-border/50 bg-card/80 p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center gap-2 mb-3">
              <Package2 className="h-3.5 w-3.5 text-primary" />
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Products</p>
            </div>
            <p className="text-2xl font-heading font-bold">{items.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">in catalog</p>
          </div>
          <div className="rounded-2xl border border-border/50 bg-card/80 p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="h-3.5 w-3.5 text-primary" />
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">With sales</p>
            </div>
            <p className="text-2xl font-heading font-bold">{itemsWithSales}</p>
            <p className="mt-1 text-xs text-muted-foreground">{hasDateFilter ? "in range" : "all time"}</p>
          </div>
          <div className="rounded-2xl border border-border/50 bg-card/80 p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center gap-2 mb-3">
              <ShoppingCart className="h-3.5 w-3.5 text-primary" />
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Units sold</p>
            </div>
            <p className="text-2xl font-heading font-bold">{totalUnitsSold}</p>
            <p className="mt-1 text-xs text-muted-foreground">{hasDateFilter ? "in range" : "all time"}</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="border border-border/40 rounded-2xl overflow-hidden bg-card/80 shadow-sm">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="sticky top-0 z-10">
              <tr className="text-xs text-muted-foreground uppercase tracking-wider bg-surface border-b border-border/40">
                <th className="px-5 py-3.5 font-medium">Name</th>
                <th className="px-5 py-3.5 font-medium">Category</th>
                <th className="px-5 py-3.5 font-medium text-right">Cost Price</th>
                <th className="px-5 py-3.5 font-medium text-right">Units Sold</th>
                <th className="px-5 py-3.5 font-medium text-center">Variants</th>
                <th className="px-5 py-3.5 font-medium text-center w-24"></th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="h-14 w-14 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
                        <Package className="h-7 w-7 text-muted-foreground/50" />
                      </div>
                      <p className="font-heading font-semibold mb-1">No items in catalog</p>
                      <p className="text-sm text-muted-foreground">Click <span className="font-medium text-primary">Add item</span> to get started.</p>
                    </div>
                  </td>
                </tr>
              ) : [...items].sort((a, b) => a.name.localeCompare(b.name)).map((item, i) => (
                <tr
                  key={item.id}
                  className="group border-b border-border/20 hover:bg-surface-hover/50 transition-colors last:border-b-0 table-row-animate"
                  style={{ animationDelay: `${i * 35}ms` }}
                >
                  <td className="px-5 py-3.5 font-medium">{item.name}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2 h-2 rounded-full shadow-sm shrink-0"
                        style={{ backgroundColor: getCategoryColor(item.category, categories) }}
                      />
                      <span className="text-muted-foreground">{item.category}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                    {item.hasVariants
                      ? <span className="text-muted-foreground/40">—</span>
                      : formatCurrency(item.costPrice, currency)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                    <span className={unitsSoldByItem.get(item.id) ? "text-foreground" : "text-muted-foreground/40"}>
                      {unitsSoldByItem.get(item.id) ?? 0}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    {item.hasVariants ? (
                      <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/15 font-normal text-[11px]">
                        {item.variants.length} variants
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground/40 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(item)}
                        className="h-7 w-7 text-muted-foreground/40 hover:text-primary hover:bg-primary/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(item.id)}
                        className="h-7 w-7 text-muted-foreground/40 hover:text-destructive hover:bg-destructive/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-2.5 border-t border-border/30 bg-surface/60 text-xs text-muted-foreground text-center">
          {items.length} item{items.length !== 1 ? "s" : ""} · {hasDateFilter ? "units sold filtered by date range" : "showing all-time units sold"}
        </div>
      </div>

      {/* Edit Modal */}
      <EditItemModal
        item={editingItem}
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        onSuccess={() => toast("Item updated successfully")}
      />

      {/* Import Modal */}
      <ImportExcelModal
        open={importModalOpen}
        onOpenChange={setImportModalOpen}
        mode="items"
        onImportItems={(imported) => {
          setItems([...items, ...imported])
          toast(`${imported.length} item${imported.length !== 1 ? "s" : ""} imported successfully`)
        }}
      />
    </div>
  )
}
