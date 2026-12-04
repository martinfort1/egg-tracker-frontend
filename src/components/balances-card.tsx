"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Scale,
    TrendingUp,
    TrendingDown,
    Wallet,
    Percent,
    Calendar,
    ChevronLeft,
    ChevronRight,
    ArrowUpRight,
    ArrowDownRight,
    Layers,
    Egg,
    ShoppingCart,
    Package,
    Bird,
    UserCheck,
    Box,
    Syringe,
    Receipt,
    Users,
    CheckCircle2,
    Clock,
    BarChart3,
    RefreshCw,
} from "lucide-react";
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ReferenceLine,
    Rectangle,
} from "recharts";

type FilterMode = "week" | "month" | "custom" | "all";

interface BalanceResponse {
    range: {
        startDate: string | null;
        endDate: string | null;
        granularity: "day" | "week" | "month";
    };
    summary: {
        totalRevenue: number;
        totalCollected: number;
        totalReceivable: number;
        totalExpenses: number;
        totalExpensesPaid: number;
        totalPayable: number;
        netProfit: number;
        cashFlowNet: number;
        profitMarginPercent: number;
        roiPercent: number;
        collectionRatePercent: number;
        operationalExpenses: number;
        operationalProfit: number;
        operationalMarginPercent: number;
        salesCount: number;
        paidSalesCount: number;
        pendingSalesCount: number;
        averageTicket: number;
    };
    production: {
        totalBoxesSold: number;
        totalBoxesPurchased: number;
        totalBoxesProduced: number;
        avgRevenuePerBox: number;
        avgNetProfitPerBox: number;
    };
    expenseBreakdown: Array<{
        key: string;
        label: string;
        total: number;
        paid: number;
        pending: number;
        count: number;
        percentage: number;
        subCategories?: Array<{ name: string; total: number }>;
    }>;
    timeline: Array<{
        key: string;
        label: string;
        revenue: number;
        expenses: number;
        profit: number;
    }>;
    topBuyers: Array<{
        buyerId: string;
        name: string;
        revenue: number;
        paid: number;
        debt: number;
        boxes: number;
        count: number;
    }>;
}

const MONTH_NAMES = [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
];

const SHORT_MONTHS = [
    "Ene",
    "Feb",
    "Mar",
    "Abr",
    "May",
    "Jun",
    "Jul",
    "Ago",
    "Sep",
    "Oct",
    "Nov",
    "Dic",
];

function toInputDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function getWeekBounds(anchor: Date): { start: Date; end: Date } {
    const start = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
    const day = start.getDay(); // 0 = Sun, 1 = Mon...
    const diffToMonday = day === 0 ? -6 : 1 - day;
    start.setDate(start.getDate() + diffToMonday);

    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    return { start, end };
}

function getMonthBounds(anchor: Date): { start: Date; end: Date } {
    const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
    return { start, end };
}

const compactFormatter = new Intl.NumberFormat("es-AR", {
    notation: "compact",
});

const CustomProfitBar = (props: any) => {
    const { x, y, width, height, payload } = props;
    const isPositive = (payload?.profit ?? 0) >= 0;
    const color = isPositive ? "#0f766e" : "#dc2626";

    return (
        <Rectangle
            x={x}
            y={y}
            width={width}
            height={height}
            fill={color}
            radius={[5, 5, 0, 0]}
        />
    );
};

const BalanceChartTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    return (
        <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-xl border border-slate-200/90 shadow-xl min-w-[215px]">
            <p className="text-xs font-bold text-slate-800 uppercase tracking-wider pb-1.5 mb-2 border-b border-slate-100">
                {label}
            </p>
            <div className="space-y-1.5 text-xs">
                {payload.map((entry: any, idx: number) => {
                    const value = Number(entry.value) || 0;
                    const isProfit = entry.dataKey === "profit";
                    const color = isProfit
                        ? value >= 0
                            ? "#0f766e"
                            : "#dc2626"
                        : entry.dataKey === "revenue"
                        ? "#10b981"
                        : "#f43f5e";
                    const name = isProfit
                        ? value >= 0
                            ? "Ganancia Neta"
                            : "Pérdida Neta"
                        : entry.name;

                    return (
                        <div key={idx} className="flex items-center justify-between gap-3">
                            <span className="flex items-center gap-1.5 text-slate-600">
                                <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: color }}
                                />
                                {name}:
                            </span>
                            <span className="font-bold" style={{ color }}>
                                {formatCurrency(value)}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const CATEGORY_META: Record<
    string,
    { icon: any; barColor: string; bgBadge: string; textBadge: string }
> = {
    eggPurchases: {
        icon: ShoppingCart,
        barColor: "bg-amber-500",
        bgBadge: "bg-amber-50",
        textBadge: "text-amber-700",
    },
    feedBags: {
        icon: Package,
        barColor: "bg-orange-500",
        bgBadge: "bg-orange-50",
        textBadge: "text-orange-700",
    },
    chickens: {
        icon: Bird,
        barColor: "bg-yellow-500",
        bgBadge: "bg-yellow-50",
        textBadge: "text-yellow-700",
    },
    employeePayments: {
        icon: UserCheck,
        barColor: "bg-indigo-500",
        bgBadge: "bg-indigo-50",
        textBadge: "text-indigo-700",
    },
    cartons: {
        icon: Box,
        barColor: "bg-amber-600",
        bgBadge: "bg-amber-50",
        textBadge: "text-amber-800",
    },
    vaccines: {
        icon: Syringe,
        barColor: "bg-cyan-500",
        bgBadge: "bg-cyan-50",
        textBadge: "text-cyan-700",
    },
    other: {
        icon: Receipt,
        barColor: "bg-rose-500",
        bgBadge: "bg-rose-50",
        textBadge: "text-rose-700",
    },
};

export function BalancesCard({ compact = false }: { compact?: boolean }) {
    const today = useMemo(() => new Date(), []);
    const [mode, setMode] = useState<FilterMode>("month");
    const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
    const [customStart, setCustomStart] = useState<string>(() => {
        const { start } = getMonthBounds(new Date());
        return toInputDate(start);
    });
    const [customEnd, setCustomEnd] = useState<string>(() => toInputDate(new Date()));

    const [data, setData] = useState<BalanceResponse | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const activeRange = useMemo(() => {
        if (mode === "all") {
            return { startDate: undefined, endDate: undefined, label: "Todo el historial" };
        }
        if (mode === "week") {
            const { start, end } = getWeekBounds(anchorDate);
            const label = `Semana ${start.getDate()} ${SHORT_MONTHS[start.getMonth()]} – ${end.getDate()} ${SHORT_MONTHS[end.getMonth()]} ${end.getFullYear()}`;
            return {
                startDate: toInputDate(start),
                endDate: toInputDate(end),
                label,
            };
        }
        if (mode === "month") {
            const { start, end } = getMonthBounds(anchorDate);
            const label = `${MONTH_NAMES[anchorDate.getMonth()]} ${anchorDate.getFullYear()}`;
            return {
                startDate: toInputDate(start),
                endDate: toInputDate(end),
                label,
            };
        }
        const sLabel = customStart ? customStart.split("-").reverse().join("/") : "Inicio";
        const eLabel = customEnd ? customEnd.split("-").reverse().join("/") : "Hoy";
        return {
            startDate: customStart || undefined,
            endDate: customEnd || undefined,
            label: `${sLabel} al ${eLabel}`,
        };
    }, [mode, anchorDate, customStart, customEnd]);

    const fetchBalance = useCallback(async () => {
        if (mode === "custom" && customStart && customEnd && customStart > customEnd) {
            return;
        }
        setIsLoading(true);
        setError(null);
        try {
            const params: Record<string, string> = {};
            if (activeRange.startDate) params.startDate = activeRange.startDate;
            if (activeRange.endDate) params.endDate = activeRange.endDate;

            const res = await api.get("/balances", { params });
            setData(res.data);
        } catch (err: any) {
            console.error("Error fetching balances:", err);
            setError("No se pudo cargar el balance financiero.");
        } finally {
            setIsLoading(false);
        }
    }, [activeRange.startDate, activeRange.endDate, mode, customStart, customEnd]);

    useEffect(() => {
        fetchBalance();
    }, [fetchBalance]);

    const handleStepPeriod = (direction: -1 | 1) => {
        setAnchorDate((prev) => {
            const next = new Date(prev);
            if (mode === "week") {
                next.setDate(next.getDate() + direction * 7);
            } else if (mode === "month") {
                next.setMonth(next.getMonth() + direction);
            }
            return next;
        });
    };

    const handleResetToCurrent = () => {
        setAnchorDate(new Date());
    };

    const summary = data?.summary;
    const production = data?.production;
    const expenseBreakdown = data?.expenseBreakdown || [];
    const timeline = data?.timeline || [];
    const topBuyers = data?.topBuyers || [];

    const isPositiveProfit = (summary?.netProfit ?? 0) >= 0;
    const isPositiveCash = (summary?.cashFlowNet ?? 0) >= 0;
    const chickenExpense = expenseBreakdown.find((e) => e.key === "chickens")?.total || 0;

    return (
        <div className="space-y-6">
            {/* Main Balance Card Container */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                {/* Top Header & Period Selector */}
                <div className="p-5 sm:p-6 bg-gradient-to-r from-emerald-50/60 via-white to-amber-50/50 border-b border-slate-100 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                    <Scale className="w-3 h-3 text-emerald-600" />
                                    Resumen Financiero
                                </span>
                                <span className="text-xs text-slate-400 font-medium">
                                    {activeRange.label}
                                </span>
                            </div>
                            <h2 className="text-xl sm:text-2xl font-['Playfair_Display'] font-bold text-slate-900 flex items-center gap-2">
                                <span>Tarjeta de Balances</span>
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Control de ingresos, gastos totales, caja real y rentabilidad del período elegido
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={fetchBalance}
                                disabled={isLoading}
                                className="h-9 px-3 rounded-xl border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                                <span className="hidden sm:inline">Actualizar</span>
                            </Button>

                            {compact && (
                                <>
                                    <Link href="/balances#costo-huevo">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-9 px-3 rounded-xl border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                        >
                                            <Egg className="w-3.5 h-3.5 text-amber-600" />
                                            <span>Costo por Huevo</span>
                                        </Button>
                                    </Link>
                                    <Link href="/balances">
                                        <Button
                                            size="sm"
                                            className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                                        >
                                            <span>Ver Balance Completo</span>
                                            <ArrowUpRight className="w-3.5 h-3.5" />
                                        </Button>
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Filter Bar: Semana / Mes / Fechas a elección / Todo */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
                        {/* Mode tabs */}
                        <div className="inline-flex flex-wrap p-1 bg-slate-100/90 rounded-xl border border-slate-200/80 gap-1 self-start">
                            {[
                                { id: "week" as FilterMode, label: "Semana" },
                                { id: "month" as FilterMode, label: "Mes" },
                                { id: "custom" as FilterMode, label: "Fechas a elección" },
                                { id: "all" as FilterMode, label: "Todo" },
                            ].map((tab) => {
                                const active = mode === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setMode(tab.id)}
                                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                            active
                                                ? "bg-white text-slate-900 shadow-xs border border-slate-200/80"
                                                : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Period Navigator or Custom Date Pickers */}
                        {(mode === "week" || mode === "month") && (
                            <div className="flex items-center gap-2 flex-wrap">
                                <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
                                    <button
                                        type="button"
                                        onClick={() => handleStepPeriod(-1)}
                                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition cursor-pointer"
                                        title={mode === "week" ? "Semana anterior" : "Mes anterior"}
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                    </button>
                                    <span className="px-3 text-xs sm:text-sm font-bold text-slate-800 min-w-[160px] text-center capitalize flex items-center justify-center gap-1.5">
                                        <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                        {activeRange.label}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleStepPeriod(1)}
                                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition cursor-pointer"
                                        title={mode === "week" ? "Semana siguiente" : "Mes siguiente"}
                                    >
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleResetToCurrent}
                                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition cursor-pointer"
                                >
                                    {mode === "week" ? "Esta semana" : "Este mes"}
                                </button>
                            </div>
                        )}

                        {mode === "custom" && (
                            <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-2xs">
                                <div className="flex items-center gap-1.5">
                                    <label className="text-[11px] font-bold uppercase text-slate-500">
                                        Desde:
                                    </label>
                                    <input
                                        type="date"
                                        value={customStart}
                                        max={customEnd || undefined}
                                        onChange={(e) => setCustomStart(e.target.value)}
                                        className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                                    />
                                </div>
                                <span className="text-slate-300 font-bold">→</span>
                                <div className="flex items-center gap-1.5">
                                    <label className="text-[11px] font-bold uppercase text-slate-500">
                                        Hasta:
                                    </label>
                                    <input
                                        type="date"
                                        value={customEnd}
                                        min={customStart || undefined}
                                        onChange={(e) => setCustomEnd(e.target.value)}
                                        className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const end = new Date();
                                        const start = new Date();
                                        start.setDate(start.getDate() - 14);
                                        setCustomStart(toInputDate(start));
                                        setCustomEnd(toInputDate(end));
                                    }}
                                    className="text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-1 rounded-lg transition cursor-pointer"
                                >
                                    15 días
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const end = new Date();
                                        const start = new Date();
                                        start.setDate(start.getDate() - 30);
                                        setCustomStart(toInputDate(start));
                                        setCustomEnd(toInputDate(end));
                                    }}
                                    className="text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-1 rounded-lg transition cursor-pointer"
                                >
                                    30 días
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Body */}
                <div className="p-5 sm:p-6 space-y-6">
                    {error ? (
                        <div className="p-6 text-center bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm font-medium">
                            {error}
                        </div>
                    ) : isLoading && !data ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
                            {[1, 2, 3, 4].map((i) => (
                                <div key={i} className="h-32 rounded-2xl bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <>
                            {/* 4 Primary KPI Cards */}
                            <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 transition-opacity ${isLoading ? "opacity-60" : "opacity-100"}`}>
                                {/* 1. Ganado / Ingresos */}
                                <div className="relative overflow-hidden bg-gradient-to-br from-emerald-50/80 via-white to-white rounded-2xl border border-emerald-200/80 p-4 shadow-2xs">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                                            Total Ingresos
                                        </span>
                                        <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                                            <ArrowUpRight className="w-4 h-4" />
                                        </div>
                                    </div>
                                    <p className="text-2xl font-black text-emerald-700 tracking-tight">
                                        {formatCurrency(summary?.totalRevenue || 0)}
                                    </p>
                                    <div className="mt-2.5 pt-2 border-t border-emerald-100/80 space-y-1 text-[11px]">
                                        <div className="flex justify-between text-slate-600">
                                            <span>Cobrado en mano:</span>
                                            <span className="font-bold text-emerald-700">
                                                {formatCurrency(summary?.totalCollected || 0)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between text-slate-500">
                                            <span>Por cobrar ({summary?.pendingSalesCount || 0}):</span>
                                            <span className="font-semibold text-amber-700">
                                                {formatCurrency(summary?.totalReceivable || 0)}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* 2. Gastado / Egresos */}
                                <div className="relative overflow-hidden bg-gradient-to-br from-rose-50/80 via-white to-white rounded-2xl border border-rose-200/80 p-4 shadow-2xs">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                                            Total Gastado
                                        </span>
                                        <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                                            <ArrowDownRight className="w-4 h-4" />
                                        </div>
                                    </div>
                                    <p className="text-2xl font-black text-rose-600 tracking-tight">
                                        {formatCurrency(summary?.totalExpenses || 0)}
                                    </p>
                                    <div className="mt-2.5 pt-2 border-t border-rose-100/80 space-y-1 text-[11px]">
                                        <div className="flex justify-between text-slate-600">
                                            <span>Pagado efectivo:</span>
                                            <span className="font-bold text-rose-700">
                                                {formatCurrency(summary?.totalExpensesPaid || 0)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between text-slate-500">
                                            <span>Deuda a proveedores:</span>
                                            <span className="font-semibold text-amber-700">
                                                {formatCurrency(summary?.totalPayable || 0)}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* 3. Balance / Ganancia Neta */}
                                <div
                                    className={`relative overflow-hidden rounded-2xl border p-4 shadow-2xs bg-gradient-to-br ${
                                        isPositiveProfit
                                            ? "from-teal-50/80 via-white to-white border-teal-200/80"
                                            : "from-rose-50/90 via-white to-white border-rose-300"
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <span
                                            className={`text-[11px] font-bold uppercase tracking-wider ${
                                                isPositiveProfit ? "text-teal-800" : "text-rose-800"
                                            }`}
                                        >
                                            {isPositiveProfit ? "Ganancia Neta" : "Resultado Neto"}
                                        </span>
                                        <div
                                            className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                                isPositiveProfit
                                                    ? "bg-teal-100 text-teal-700"
                                                    : "bg-rose-100 text-rose-700"
                                            }`}
                                        >
                                            {isPositiveProfit ? (
                                                <TrendingUp className="w-4 h-4" />
                                            ) : (
                                                <TrendingDown className="w-4 h-4" />
                                            )}
                                        </div>
                                    </div>
                                    <p
                                        className={`text-2xl font-black tracking-tight ${
                                            isPositiveProfit ? "text-teal-700" : "text-rose-600"
                                        }`}
                                    >
                                        {isPositiveProfit ? "+" : ""}
                                        {formatCurrency(summary?.netProfit || 0)}
                                    </p>
                                    <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1 text-[11px]">
                                        <div className="flex justify-between text-slate-600">
                                            <span>Caja real (cobrado - pagado):</span>
                                            <span
                                                className={`font-bold ${
                                                    isPositiveCash ? "text-emerald-700" : "text-rose-600"
                                                }`}
                                            >
                                                {isPositiveCash ? "+" : ""}
                                                {formatCurrency(summary?.cashFlowNet || 0)}
                                            </span>
                                        </div>
                                        {chickenExpense > 0 ? (
                                            <div className="flex justify-between text-slate-500">
                                                <span>Operativo (sin gallinas):</span>
                                                <span className="font-semibold text-slate-800">
                                                    {formatCurrency(summary?.operationalProfit || 0)}
                                                </span>
                                            </div>
                                        ) : (
                                            <div className="flex justify-between text-slate-500">
                                                <span>Ventas registradas:</span>
                                                <span className="font-semibold text-slate-800">
                                                    {summary?.salesCount || 0} ventas
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* 4. Rentabilidad & Margen */}
                                <div className="relative overflow-hidden bg-gradient-to-br from-amber-50/80 via-white to-white rounded-2xl border border-amber-200/80 p-4 shadow-2xs">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                                            Rentabilidad
                                        </span>
                                        <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                                            <Percent className="w-4 h-4" />
                                        </div>
                                    </div>
                                    <div className="flex items-baseline gap-2">
                                        <p
                                            className={`text-2xl font-black tracking-tight ${
                                                (summary?.profitMarginPercent ?? 0) >= 0
                                                    ? "text-amber-700"
                                                    : "text-rose-600"
                                            }`}
                                        >
                                            {(summary?.profitMarginPercent || 0).toFixed(1)}%
                                        </p>
                                        <span className="text-[11px] font-semibold text-slate-500">
                                            margen neto
                                        </span>
                                    </div>
                                    <div className="mt-2.5 pt-2 border-t border-amber-100/80 space-y-1 text-[11px]">
                                        <div className="flex justify-between text-slate-600">
                                            <span>Retorno sobre gasto (ROI):</span>
                                            <span
                                                className={`font-bold ${
                                                    (summary?.roiPercent ?? 0) >= 0
                                                        ? "text-emerald-700"
                                                        : "text-rose-600"
                                                }`}
                                            >
                                                {(summary?.roiPercent || 0) >= 0 ? "+" : ""}
                                                {(summary?.roiPercent || 0).toFixed(1)}%
                                            </span>
                                        </div>
                                        <div className="flex justify-between text-slate-500">
                                            <span>Efectividad de cobro:</span>
                                            <span className="font-semibold text-slate-800">
                                                {(summary?.collectionRatePercent || 0).toFixed(0)}%
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Expense Breakdown + Cash/Production Summary */}
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                {/* Desglose de Gastos */}
                                <div className={`${compact ? "lg:col-span-7" : "lg:col-span-7"} bg-slate-50/60 rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4`}>
                                    <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
                                        <div>
                                            <h3 className="text-sm font-bold text-slate-900">
                                                Desglose de Gastos del Período
                                            </h3>
                                            <p className="text-[11px] text-slate-500">
                                                Participación de cada rubro sobre el total gastado
                                            </p>
                                        </div>
                                        <span className="text-xs font-extrabold text-rose-600 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg">
                                            {formatCurrency(summary?.totalExpenses || 0)}
                                        </span>
                                    </div>

                                    {expenseBreakdown.every((e) => e.total === 0) ? (
                                        <div className="py-8 text-center text-xs text-slate-400">
                                            No se registraron gastos en este período.
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {expenseBreakdown.map((item) => {
                                                const meta = CATEGORY_META[item.key] || CATEGORY_META.other;
                                                const Icon = meta.icon;
                                                return (
                                                    <div key={item.key} className="space-y-1.5">
                                                        <div className="flex items-center justify-between gap-2 text-xs">
                                                            <div className="flex items-center gap-2 min-w-0">
                                                                <span
                                                                    className={`w-6 h-6 rounded-lg ${meta.bgBadge} ${meta.textBadge} flex items-center justify-center shrink-0`}
                                                                >
                                                                    <Icon className="w-3.5 h-3.5" />
                                                                </span>
                                                                <span className="font-semibold text-slate-800 truncate">
                                                                    {item.label}
                                                                </span>
                                                                {item.count > 0 && (
                                                                    <span className="text-[10px] text-slate-400 font-medium">
                                                                        ({item.count})
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-2 shrink-0">
                                                                <span className="text-[11px] font-semibold text-slate-400">
                                                                    {item.percentage.toFixed(1)}%
                                                                </span>
                                                                <span className="font-bold text-slate-900 min-w-[85px] text-right">
                                                                    {formatCurrency(item.total)}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <div className="w-full h-2 bg-slate-200/70 rounded-full overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full transition-all duration-500 ${meta.barColor}`}
                                                                style={{
                                                                    width: `${Math.min(100, Math.max(item.total > 0 ? 2 : 0, item.percentage))}%`,
                                                                }}
                                                            />
                                                        </div>

                                                        {item.pending > 0 && (
                                                            <p className="text-[10px] text-amber-700 font-medium pl-8">
                                                                Pagado: {formatCurrency(item.paid)} · Pendiente: {formatCurrency(item.pending)}
                                                            </p>
                                                        )}

                                                        {!compact &&
                                                            item.subCategories &&
                                                            item.subCategories.length > 0 && (
                                                                <div className="pl-8 pt-0.5 flex flex-wrap gap-1.5">
                                                                    {item.subCategories.map((sub) => (
                                                                        <span
                                                                            key={sub.name}
                                                                            className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md"
                                                                        >
                                                                            {sub.name}: {formatCurrency(sub.total)}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                {/* Resumen de Caja y Cajones */}
                                <div className={`${compact ? "lg:col-span-5" : "lg:col-span-5"} flex flex-col gap-4`}>
                                    {/* Caja Real */}
                                    <div className="bg-slate-50/60 rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3">
                                        <div className="flex items-center gap-2 border-b border-slate-200/70 pb-2.5">
                                            <Wallet className="w-4 h-4 text-emerald-600" />
                                            <h3 className="text-sm font-bold text-slate-900">
                                                Estado de Caja y Deudas
                                            </h3>
                                        </div>

                                        <div className="space-y-2 text-xs">
                                            <div className="flex justify-between items-center">
                                                <span className="text-slate-600 flex items-center gap-1.5">
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                                    Dinero ingresado (cobrado):
                                                </span>
                                                <span className="font-bold text-emerald-700">
                                                    {formatCurrency(summary?.totalCollected || 0)}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-slate-600 flex items-center gap-1.5">
                                                    <ArrowDownRight className="w-3.5 h-3.5 text-rose-500" />
                                                    Dinero salido (pagado):
                                                </span>
                                                <span className="font-bold text-rose-600">
                                                    {formatCurrency(summary?.totalExpensesPaid || 0)}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center pt-2 border-t border-slate-200/70 font-bold text-sm">
                                                <span className="text-slate-800">Flujo de Caja Neto:</span>
                                                <span className={isPositiveCash ? "text-emerald-700" : "text-rose-600"}>
                                                    {isPositiveCash ? "+" : ""}
                                                    {formatCurrency(summary?.cashFlowNet || 0)}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 pt-1">
                                            <div className="bg-white border border-amber-200/80 rounded-xl p-2.5">
                                                <span className="text-[10px] font-bold uppercase text-amber-700 flex items-center gap-1">
                                                    <Clock className="w-3 h-3" />
                                                    Te deben (clientes)
                                                </span>
                                                <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                                                    {formatCurrency(summary?.totalReceivable || 0)}
                                                </p>
                                            </div>
                                            <div className="bg-white border border-rose-200/80 rounded-xl p-2.5">
                                                <span className="text-[10px] font-bold uppercase text-rose-700 flex items-center gap-1">
                                                    <Clock className="w-3 h-3" />
                                                    Debés (proveedores)
                                                </span>
                                                <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                                                    {formatCurrency(summary?.totalPayable || 0)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Métricas de Cajones / Producción */}
                                    <div className="bg-amber-50/40 rounded-2xl border border-amber-200/70 p-4 sm:p-5 space-y-3 flex-1">
                                        <div className="flex items-center gap-2 border-b border-amber-200/60 pb-2.5">
                                            <Layers className="w-4 h-4 text-amber-600" />
                                            <h3 className="text-sm font-bold text-slate-900">
                                                Movimiento de Cajones
                                            </h3>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 text-center">
                                            <div className="bg-white rounded-xl border border-amber-200/60 p-2.5">
                                                <span className="text-[10px] font-bold uppercase text-slate-500 block">
                                                    Vendidos
                                                </span>
                                                <span className="text-base font-black text-emerald-700">
                                                    {formatNumber(production?.totalBoxesSold || 0)}
                                                </span>
                                            </div>
                                            <div className="bg-white rounded-xl border border-amber-200/60 p-2.5">
                                                <span className="text-[10px] font-bold uppercase text-slate-500 block">
                                                    Postura
                                                </span>
                                                <span className="text-base font-black text-amber-700">
                                                    {formatNumber(production?.totalBoxesProduced || 0)}
                                                </span>
                                            </div>
                                            <div className="bg-white rounded-xl border border-amber-200/60 p-2.5">
                                                <span className="text-[10px] font-bold uppercase text-slate-500 block">
                                                    Comprados
                                                </span>
                                                <span className="text-base font-black text-slate-800">
                                                    {formatNumber(production?.totalBoxesPurchased || 0)}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="space-y-1.5 text-xs pt-1">
                                            <div className="flex justify-between">
                                                <span className="text-slate-600">Precio prom. por cajón vendido:</span>
                                                <span className="font-bold text-slate-900">
                                                    {formatCurrency(Math.round(production?.avgRevenuePerBox || 0))}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-600">Ticket promedio por venta:</span>
                                                <span className="font-bold text-slate-900">
                                                    {formatCurrency(Math.round(summary?.averageTicket || 0))}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-600">Ganancia neta por cajón vendido:</span>
                                                <span
                                                    className={`font-bold ${
                                                        (production?.avgNetProfitPerBox || 0) >= 0
                                                            ? "text-emerald-700"
                                                            : "text-rose-600"
                                                    }`}
                                                >
                                                    {formatCurrency(Math.round(production?.avgNetProfitPerBox || 0))}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Full View Only: Timeline Chart & Top Buyers for the Period */}
            {!compact && data && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Chart */}
                    <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm flex flex-col gap-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-xs shrink-0">
                                    <BarChart3 className="w-4 h-4" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-slate-900">
                                        Evolución de Ingresos, Gastos y Ganancia
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Agrupado por{" "}
                                        {data.range.granularity === "day"
                                            ? "día"
                                            : data.range.granularity === "week"
                                            ? "semana"
                                            : "mes"}{" "}
                                        ({activeRange.label})
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/60 self-start sm:self-auto">
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                                    Ingresos
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" />
                                    Gastos
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2.5 h-2.5 rounded-xs bg-teal-700" />
                                    Ganancia
                                </span>
                            </div>
                        </div>

                        {timeline.length === 0 ? (
                            <div className="py-14 text-center text-sm text-slate-400">
                                No hay movimientos en este rango de fechas para graficar.
                            </div>
                        ) : (
                            <div className="w-full h-[300px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={timeline} barGap={4}>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#f1f5f9"
                                            vertical={false}
                                        />
                                        <XAxis
                                            dataKey="label"
                                            stroke="#94a3b8"
                                            tick={{ fill: "#64748b", fontSize: 11 }}
                                            axisLine={{ stroke: "#e2e8f0" }}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            stroke="#94a3b8"
                                            tick={{ fill: "#64748b", fontSize: 11 }}
                                            axisLine={{ stroke: "#e2e8f0" }}
                                            tickLine={false}
                                            tickFormatter={(v) => `$${compactFormatter.format(v)}`}
                                        />
                                        <ReferenceLine y={0} stroke="#cbd5e1" strokeDasharray="3 3" />
                                        <Tooltip content={<BalanceChartTooltip />} />
                                        <Bar
                                            dataKey="revenue"
                                            name="Ingresos"
                                            fill="#10b981"
                                            radius={[5, 5, 0, 0]}
                                        />
                                        <Bar
                                            dataKey="expenses"
                                            name="Gastos"
                                            fill="#f43f5e"
                                            radius={[5, 5, 0, 0]}
                                        />
                                        <Bar
                                            dataKey="profit"
                                            name="Ganancia Neta"
                                            shape={<CustomProfitBar />}
                                            fill="#0f766e"
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    {/* Top Clients of the selected period */}
                    <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm flex flex-col gap-4">
                        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                                <Users className="w-4 h-4" />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-slate-900">
                                    Principales Clientes
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Mayores compradores del período
                                </p>
                            </div>
                        </div>

                        {topBuyers.length === 0 ? (
                            <div className="py-12 text-center text-xs text-slate-400">
                                Sin ventas registradas en estas fechas.
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {topBuyers.map((buyer, idx) => (
                                    <Link
                                        key={buyer.buyerId}
                                        href={`/buyers/${buyer.buyerId}`}
                                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 hover:bg-amber-50/60 border border-slate-200/70 hover:border-amber-300 transition-all group"
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                                                {idx + 1}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold text-slate-900 truncate group-hover:text-amber-800">
                                                    {buyer.name}
                                                </p>
                                                <p className="text-[11px] text-slate-500">
                                                    {buyer.count} {buyer.count === 1 ? "venta" : "ventas"} ·{" "}
                                                    {formatNumber(buyer.boxes)} caj.
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <p className="text-xs font-extrabold text-emerald-700">
                                                {formatCurrency(buyer.revenue)}
                                            </p>
                                            {buyer.debt > 0 && (
                                                <p className="text-[10px] font-semibold text-amber-700">
                                                    Debe {formatCurrency(buyer.debt)}
                                                </p>
                                            )}
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
