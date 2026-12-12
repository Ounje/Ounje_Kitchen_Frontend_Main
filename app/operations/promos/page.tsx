"use client";

import { NativeSelect } from "@/components/ui/native-select";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { promoService } from "@/lib/api/services/promo.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Tag, Plus, Trash2, ToggleLeft, ToggleRight, Clock, Calendar, Edit2 } from "lucide-react";
import Pagination from "@/components/Pagination";
import { useConfirm } from "@/components/shared/ConfirmDialog";

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-green-100 text-green-700" },
  inactive: { label: "Inactive", className: "bg-gray-100 text-gray-600" },
  pending_approval: { label: "Pending Approval", className: "bg-amber-100 text-amber-700" },
  declined: { label: "Declined", className: "bg-red-100 text-red-700" },
};

/** ISO/Date → value for <input type="datetime-local"> in the user's local time. */
function toLocalInput(value?: string | Date | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function PromosPage() {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPromo, setSelectedPromo] = useState<any | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [formData, setFormData] = useState<any>({
    name: "",
    eventName: "",
    code: "",
    validUntil: "",
    type: "percentage",
    value: "",
    usageLimit: "100",
    maxUsesPerUser: "1",
    minOrderValue: "0",
    applicableTo: "all",
  });
  const [isDateConfirmed, setIsDateConfirmed] = useState(false);

  const { data: allPromos = [], isLoading } = useQuery({
    queryKey: ["promos"],
    queryFn: async () => {
      const res: any = await promoService.getAllPromos();
      return (
        Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
            ? res.data
            : Array.isArray(res?.promos)
              ? res.promos
              : []
      ) as any[];
    },
  });

  const totalPages = Math.max(1, Math.ceil(allPromos.length / pageSize));
  const promos = allPromos.slice((page - 1) * pageSize, page * pageSize);

  const createMutation = useMutation({
    mutationFn: (data: any) => promoService.createPromo(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promos"] });
      toast.success("Promo submitted for Admin approval");
      setIsDialogOpen(false);
    },
    onError: (err: any) => toast.error(err.message || "Failed to create promo"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => promoService.updatePromo(id, data),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["promos"] });
      toast.success(res?.message || "Promo updated successfully");
      setIsDialogOpen(false);
    },
    onError: (err: any) => toast.error(err.message || "Failed to update promo"),
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => promoService.togglePromo(id),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["promos"] });
      toast.success(res?.message || "Status updated");
    },
    onError: (err: any) => toast.error(err.message || "Failed to toggle status"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => promoService.deletePromo(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promos"] });
      toast.success("Promo deleted");
    },
    onError: (err: any) => toast.error(err.message || "Failed to delete promo"),
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = {
      ...formData,
      value: Number(formData.value),
      usageLimit: Number(formData.usageLimit),
      maxUsesPerUser: Number(formData.maxUsesPerUser),
      minOrderValue: Number(formData.minOrderValue),
      startsAt: new Date().toISOString(), // Default to now
    };

    if (selectedPromo) {
      updateMutation.mutate({ id: selectedPromo.id || selectedPromo._id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const syncForm = (promo: any | null) => {
    if (promo) {
      setFormData({
        name: promo.name || "",
        eventName: promo.eventName || "",
        code: promo.code || "",
        validUntil: toLocalInput(promo.expiresAt ?? promo.validUntil),
        type: promo.type || promo.discountType || "percentage",
        value: promo.value || promo.discountValue || "",
        usageLimit: promo.usageLimit || promo.maxTotalUses || "100",
        maxUsesPerUser: promo.maxUsesPerUser || "1",
        minOrderValue: promo.minOrderValue || "0",
        applicableTo:
          (Array.isArray(promo.applicableTo) ? promo.applicableTo[0] : promo.applicableTo) || "all",
      });
      setIsDateConfirmed(!!(promo.expiresAt ?? promo.validUntil));
    } else {
      setFormData({
        name: "",
        eventName: "",
        code: "",
        validUntil: "",
        type: "percentage",
        value: "",
        usageLimit: "100",
        maxUsesPerUser: "1",
        minOrderValue: "0",
        applicableTo: "all",
      });
      setIsDateConfirmed(false);
    }
  };

  const openCreate = () => {
    setSelectedPromo(null);
    syncForm(null);
    setIsDialogOpen(true);
  };

  const openEdit = (promo: any) => {
    setSelectedPromo(promo);
    syncForm(promo);
    setIsDialogOpen(true);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const inputCls = "bg-gray-50 border-gray-200 focus:border-primary h-9 text-sm";
  const labelCls = "text-xs font-semibold text-gray-600 uppercase tracking-wide";

  return (
    <div className="w-full space-y-6 p-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary">Promo Codes</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Create and manage discount codes (require Admin approval)
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate} className="bg-primary hover:bg-primary/90 gap-2 shadow-sm">
              <Plus className="w-4 h-4" /> Create Promo
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] bg-white rounded-xl shadow-2xl">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-primary" />
                <DialogTitle className="text-primary">
                  {selectedPromo ? "Edit Promo Code" : "Create New Promo Code"}
                </DialogTitle>
              </div>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-3 mt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="name" className={labelCls}>
                    Promo Name
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    required
                    value={formData.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    placeholder="e.g. Summer Special"
                    className={inputCls}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="eventName" className={labelCls}>
                    Event Name
                  </Label>
                  <Input
                    id="eventName"
                    name="eventName"
                    value={formData.eventName}
                    onChange={(e) => handleInputChange("eventName", e.target.value)}
                    placeholder="e.g. Christmas"
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="code" className={labelCls}>
                    Promo Code
                  </Label>
                  <Input
                    id="code"
                    name="code"
                    required
                    value={formData.code}
                    onChange={(e) => handleInputChange("code", e.target.value)}
                    placeholder="SUMMER20"
                    className={`${inputCls} uppercase font-mono tracking-widest`}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="validUntil" className={labelCls}>
                    Valid Until
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="validUntil"
                      name="validUntil"
                      type="datetime-local"
                      required
                      value={formData.validUntil}
                      onChange={(e) => {
                        handleInputChange("validUntil", e.target.value);
                        setIsDateConfirmed(false);
                      }}
                      className={`${inputCls} flex-1 ${isDateConfirmed ? "border-green-500 bg-green-50" : ""}`}
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        if (formData.validUntil) {
                          setIsDateConfirmed(true);
                          toast.success("Date confirmed");
                        }
                      }}
                      className={`h-9 px-3 ${isDateConfirmed ? "bg-green-600" : "bg-gray-200 text-gray-700 hover:bg-gray-300"}`}
                    >
                      {isDateConfirmed ? "OK" : "OK"}
                    </Button>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="type" className={labelCls}>
                    Discount Type
                  </Label>
                  <NativeSelect
                    id="type"
                    name="type"
                    required
                    value={formData.type}
                    onChange={(e) => handleInputChange("type", e.target.value)}
                    className="w-full"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed_amount">Fixed Amount (₦)</option>
                  </NativeSelect>
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="value" className={labelCls}>
                    Value
                  </Label>
                  <Input
                    id="value"
                    name="value"
                    type="number"
                    step="0.01"
                    required
                    value={formData.value}
                    onChange={(e) => handleInputChange("value", e.target.value)}
                    placeholder="20"
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="usageLimit" className={labelCls}>
                    Max Total Uses
                  </Label>
                  <Input
                    id="usageLimit"
                    name="usageLimit"
                    type="number"
                    required
                    value={formData.usageLimit}
                    onChange={(e) => handleInputChange("usageLimit", e.target.value)}
                    placeholder="100"
                    className={inputCls}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="maxUsesPerUser" className={labelCls}>
                    Per User Limit
                  </Label>
                  <Input
                    id="maxUsesPerUser"
                    name="maxUsesPerUser"
                    type="number"
                    required
                    value={formData.maxUsesPerUser}
                    onChange={(e) => handleInputChange("maxUsesPerUser", e.target.value)}
                    placeholder="1"
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="minOrderValue" className={labelCls}>
                    Min Order (₦)
                  </Label>
                  <Input
                    id="minOrderValue"
                    name="minOrderValue"
                    type="number"
                    step="0.01"
                    required
                    value={formData.minOrderValue}
                    onChange={(e) => handleInputChange("minOrderValue", e.target.value)}
                    placeholder="500"
                    className={inputCls}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="applicableTo" className={labelCls}>
                    Applicable To
                  </Label>
                  <NativeSelect
                    id="applicableTo"
                    name="applicableTo"
                    required
                    value={formData.applicableTo}
                    onChange={(e) => handleInputChange("applicableTo", e.target.value)}
                    className="w-full"
                  >
                    <option value="all">Entire Order</option>
                    <option value="combo">Combo Meals Only</option>
                  </NativeSelect>
                </div>
              </div>

              {!selectedPromo && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-[10px] text-amber-700 space-y-1">
                  <div className="flex items-start gap-2">
                    <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>Promo codes require SuperAdmin approval before going live.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Tag className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      <b>Tip:</b> For Combo-only promos, set value to <b>16.67%</b> to correctly
                      reverse the platform markup.
                    </span>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="w-full bg-primary hover:bg-primary/90 gap-2"
              >
                <Tag className="w-4 h-4" />
                {selectedPromo
                  ? updateMutation.isPending
                    ? "Updating..."
                    : "Update Promo Code"
                  : createMutation.isPending
                    ? "Submitting..."
                    : "Submit for Approval"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-14 bg-gray-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : promos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-4 text-gray-400">
            <Tag className="w-12 h-12 opacity-20" />
            <p className="text-sm font-medium">No promo codes found</p>
            <p className="text-xs">Create your first promo using the button above</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="modern-table">
              <thead>
                <tr>
                  <th className="text-left">Code</th>
                  <th className="text-left">Event</th>
                  <th className="text-left">Discount</th>
                  <th className="text-left">Min Order</th>
                  <th className="text-left">Valid Until</th>
                  <th className="text-left">Usage</th>
                  <th className="text-left">Uses</th>
                  <th className="text-left">Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {promos.map((promo: any) => {
                  const status = promo.status || (promo.isActive !== false ? "active" : "inactive");
                  const statusCfg = STATUS_CONFIG[status] || STATUS_CONFIG.inactive;
                  return (
                    <tr
                      key={promo.id || promo._id}
                      className="hover:bg-gray-50/80 transition-colors"
                    >
                      <td>
                        <span className="font-mono font-bold text-primary bg-primary/5 px-2 py-0.5 rounded text-xs tracking-wider">
                          {promo.code}
                        </span>
                      </td>
                      <td className="text-gray-600 text-xs">{promo.eventName || "—"}</td>
                      <td className="font-semibold text-gray-800">
                        {promo.type === "percentage" ? `${promo.value}%` : `₦${promo.value}`}
                        <span className="text-xs text-gray-400 font-normal ml-1 capitalize">
                          ({promo.type})
                        </span>
                        <div className="text-[10px] text-primary font-normal uppercase">
                          Applies to:{" "}
                          {(Array.isArray(promo.applicableTo)
                            ? promo.applicableTo.join(", ")
                            : promo.applicableTo) || "all"}
                        </div>
                      </td>
                      <td className="text-gray-600 text-xs">₦{promo.minOrderValue}</td>
                      <td className="text-gray-500 text-xs whitespace-nowrap">
                        {(promo.expiresAt ?? promo.validUntil) ? (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(promo.expiresAt ?? promo.validUntil).toLocaleDateString()}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="text-gray-500 text-xs whitespace-nowrap">
                        {promo.maxUsesPerUser}/user
                        <span className="text-gray-300 mx-1">·</span>
                        {promo.usageLimit || promo.maxTotalUses} total
                      </td>
                      <td className="text-gray-500 text-xs font-semibold">
                        {promo.uniqueUsersCount || 0} users
                      </td>
                      <td>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${statusCfg.className}`}
                        >
                          {statusCfg.label}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-blue-400 hover:text-blue-600 hover:bg-blue-50"
                            onClick={() => openEdit(promo)}
                            title="Edit promo"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-gray-400 hover:text-primary hover:bg-primary/5"
                            onClick={() => toggleMutation.mutate(promo.id || promo._id)}
                            disabled={
                              toggleMutation.isPending ||
                              !["active", "inactive"].includes(promo.status ?? "active")
                            }
                            title={
                              promo.status === "pending_approval"
                                ? "Awaiting Super Admin approval"
                                : promo.status === "declined"
                                  ? "Declined — edit to resubmit"
                                  : promo.isActive !== false
                                    ? "Deactivate"
                                    : "Activate"
                            }
                          >
                            {promo.isActive !== false ? (
                              <ToggleRight className="w-4 h-4 text-green-500" />
                            ) : (
                              <ToggleLeft className="w-4 h-4 text-gray-400" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-red-400 hover:text-red-600 hover:bg-red-50"
                            onClick={async () => {
                              const ok = await confirm({
                                title: "Delete this promo code?",
                                description:
                                  "Customers will no longer be able to use it. This cannot be undone.",
                                confirmText: "Delete",
                                destructive: true,
                              });
                              if (ok) deleteMutation.mutate(promo.id || promo._id);
                            }}
                            aria-label="Delete promo"
                            disabled={deleteMutation.isPending}
                            title="Delete promo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!isLoading && allPromos.length > 0 && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(s) => {
            setPageSize(s);
            setPage(1);
          }}
        />
      )}
    </div>
  );
}
