"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Egg,
    Layers,
    Box,
    Package,
    UserCheck,
    Syringe,
    Receipt,
    Bird,
    Calendar,
    ChevronLeft,
    ChevronRight,
    Calculator,
    TrendingUp,
    TrendingDown,
    AlertCircle,
    Info,
    RefreshCw,
    BarChart3,
    CheckSquare,
    Square,
} from "lucide-react";
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Cell,
} from "recharts";

interface CostBreakdownItem {
    key: string;
    label: string;
    periodTotal: number;
    weeklyAmount: number;
    count: number;
    includedByDefault: boolean;
    subCategories?: Array<{ name: string; total: number; weekly: number }>;
}

interface WeeklyEggCostResponse {
    range: {
        weekStart: string;
        weekEnd: string;
        periodStart: string;
        weeksCount: number;
        totalDaysInPeriod: number;
    };
    production: {
        recordedDaysCount: number;
        totalRecordedEggs: number;
        totalRecordedBoxes: number;
        avgDailyEggs: number;
        avgDailyBoxes: number;
        weeklyEstimatedEggs: number;
        weeklyEstimatedBoxes: number;
        activeChickensCount: number;
        layingRatePercent: number;
    };
    costs: {
        periodProductionCost: number;
        weeklyProductionCost: number;
        costPerEgg: number;
        costPerCarton: number;
        costPerBox: number;
    };
    salesReference: {
        boxesSold: number;
        avgSalePricePerEgg: number;
        avgSalePricePerCarton: number;
        avgSalePricePerBox: number;
    };
    costBreakdown: CostBreakdownItem[];
    weeklyHistory: Array<{
        weekStart: string;
        weekEnd: string;
        label: string;
        recordedDays: number;
        avgDailyEggs: number;
        weeklyEstimatedEggs: number;
        weeklyEstimatedBoxes: number;
        productionCost: number;
        feedCost: number;
        costPerEgg: number;
        costPerCarton: number;
        costPerBox: number;
    }>;
}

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

function getMonday(anchor: Date): Date {
    const start = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
    const day = start.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    start.setDate(start.getDate() + diffToMonday);
    return start;
}

function formatUnitCurrency(val: number): string {
    return `$${formatNumber(val, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

const RUBRO_META: Record<
    string,
    { icon: any; barColor: string; bgBadge: string; textBadge: string }
> = {
    feedBags: {
        icon: Package,
        barColor: "bg-amber-500",
        bgBadge: "bg-amber-50",
        textBadge: "text-amber-700",
    },
    employeePayments: {
        icon: UserCheck,
        barColor: "bg-indigo-500",
        bgBadge: "bg-indigo-50",
        textBadge: "text-indigo-700",
    },
    cartons: {
        icon: Box,
        barColor: "bg-orange-500",
        bgBadge: "bg-orange-50",
        textBadge: "text-orange-700",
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
    chickens: {
        icon: Bird,
        barColor: "bg-yellow-500",
        bgBadge: "bg-yellow-50",
        textBadge: "text-yellow-700",
    },
};

const UnitCostTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const item = payload[0]?.payload;
    if (!item) return null;

    return (
        <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-xl border border-slate-200/90 shadow-xl min-w-[220px] text-xs space-y-1.5">
            <p className="font-bold text-slate-900 border-b border-slate-100 pb-1.5">
                {item.label} ({item.recordedDays}/7 días)
            </p>
            <div className="flex justify-between gap-3">
                <span className="text-slate-600">Costo por huevo:</span>
                <span className="font-extrabold text-amber-700">
                    {formatUnitCurrency(item.costPerEgg)}
                </span>
            </div>
            <div className="flex justify-between gap-3">
                <span className="text-slate-600">Costo por bandeja (30):</span>
                <span className="font-bold text-slate-900">
                    {formatCurrency(item.costPerCarton)}
                </span>
            </div>
            <div className="flex justify-between gap-3">
                <span className="text-slate-600">Costo por cajón (360):</span>
                <span className="font-bold text-slate-900">
                    {formatCurrency(item.costPerBox)}
                </span>
            </div>
            <div className="pt-1 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
                <div className="flex justify-between">
                    <span>Gasto semanal:</span>
                    <span className="font-semibold text-rose-600">
                        {formatCurrency(item.productionCost)}
                    </span>
                </div>
                <div className="flex justify-between">
                    <span>Postura est. semana:</span>
                    <span className="font-semibold text-slate-700">
                        {formatNumber(item.weeklyEstimatedBoxes)} caj. ({formatNumber(item.weeklyEstimatedEggs)} h.)
                    </span>
                </div>
            </div>
        </div>
    );
};

export function WeeklyEggCostCard() {
    const [anchorMonday, setAnchorMonday] = useState<Date>(() => getMonday(new Date()));
    const [weeksWindow, setWeeksWindow] = useState<1 | 4>(1);
    const [includedKeys, setIncludedKeys] = useState<Record<string, boolean>>({
        feedBags: true,
        employeePayments: true,
        cartons: true,
        vaccines: true,
        other: true,
        chickens: false,
    });
    const [manualDailyBoxes, setManualDailyBoxes] = useState<string>("");

    const [data, setData] = useState<WeeklyEggCostResponse | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const weekLabel = useMemo(() => {
        const end = new Date(
            anchorMonday.getFullYear(),
            anchorMonday.getMonth(),
            anchorMonday.getDate() + 6
        );
        return `${anchorMonday.getDate()} ${SHORT_MONTHS[anchorMonday.getMonth()]} – ${end.getDate()} ${SHORT_MONTHS[end.getMonth()]} ${end.getFullYear()}`;
    }, [anchorMonday]);

    const fetchUnitCost = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await api.get("/balances/egg-unit-cost", {
                params: {
                    weekStart: toInputDate(anchorMonday),
                    weeks: String(weeksWindow),
                },
            });
            setData(res.data);
        } catch (err) {
            console.error("Error fetching weekly egg unit cost:", err);
            setError("No se pudo calcular el costo unitario semanal.");
        } finally {
            setIsLoading(false);
        }
    }, [anchorMonday, weeksWindow]);

    useEffect(() => {
        fetchUnitCost();
    }, [fetchUnitCost]);

    const handleStepWeek = (direction: -1 | 1) => {
        setAnchorMonday((prev) => {
            const next = new Date(prev);
            next.setDate(next.getDate() + direction * 7);
            return next;
        });
    };

    const handleToggleKey = (key: string) => {
        setIncludedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    // Real-time recalculated figures based on selected rubros and optional manual daily laying simulation
    const computed = useMemo(() => {
        if (!data) return null;

        const activeBreakdown = data.costBreakdown.map((item) => ({
            ...item,
            included: Boolean(includedKeys[item.key]),
        }));

        const totalWeeklyCost = activeBreakdown.reduce(
            (sum, item) => sum + (item.included ? item.weeklyAmount : 0),
            0
        );

        const parsedManualBoxes = parseFloat(manualDailyBoxes.replace(",", "."));
        const usingManual = !isNaN(parsedManualBoxes) && parsedManualBoxes > 0;

        const effectiveDailyBoxes = usingManual
            ? parsedManualBoxes
            : data.production.avgDailyBoxes;
        const effectiveDailyEggs = usingManual
            ? Math.round(parsedManualBoxes * 360)
            : data.production.avgDailyEggs;
        const effectiveWeeklyEggs = usingManual
            ? Math.round(parsedManualBoxes * 360 * 7)
            : data.production.weeklyEstimatedEggs;
        const effectiveWeeklyBoxes = effectiveWeeklyEggs / 360;

        const costPerEgg =
            effectiveWeeklyEggs > 0 ? totalWeeklyCost / effectiveWeeklyEggs : 0;
        const costPerCarton = costPerEgg * 30;
        const costPerBox = costPerEgg * 360;

        const hasSaleRef = data.salesReference.avgSalePricePerEgg > 0;
        const marginPerEgg = hasSaleRef
            ? data.salesReference.avgSalePricePerEgg - costPerEgg
            : null;
        const marginPerCarton = hasSaleRef
            ? data.salesReference.avgSalePricePerCarton - costPerCarton
            : null;
        const marginPerBox = hasSaleRef
            ? data.salesReference.avgSalePricePerBox - costPerBox
            : null;
        const marginPercent =
            hasSaleRef && data.salesReference.avgSalePricePerEgg > 0
                ? ((data.salesReference.avgSalePricePerEgg - costPerEgg) /
                      data.salesReference.avgSalePricePerEgg) *
                  100
                : null;

        const rows = activeBreakdown
            .map((item) => {
                const share =
                    item.included && totalWeeklyCost > 0
                        ? (item.weeklyAmount / totalWeeklyCost) * 100
                        : 0;
                const perEgg =
                    item.included && effectiveWeeklyEggs > 0
                        ? item.weeklyAmount / effectiveWeeklyEggs
                        : 0;
                const perBox = perEgg * 360;
                return {
                    ...item,
                    share,
                    perEgg,
                    perBox,
                };
            })
            .sort((a, b) => {
                if (a.included !== b.included) return a.included ? -1 : 1;
                return b.weeklyAmount - a.weeklyAmount;
            });

        return {
            totalWeeklyCost,
            usingManual,
            effectiveDailyBoxes,
            effectiveDailyEggs,
            effectiveWeeklyEggs,
            effectiveWeeklyBoxes,
            costPerEgg,
            costPerCarton,
            costPerBox,
            hasSaleRef,
            marginPerEgg,
            marginPerCarton,
            marginPerBox,
            marginPercent,
            rows,
        };
    }, [data, includedKeys, manualDailyBoxes]);

    const currentWeekKey = toInputDate(anchorMonday);

    return (
        <div
            id="costo-huevo"
            className="bg-white rounded-2xl border border-amber-200/90 shadow-sm overflow-hidden scroll-mt-6"
        >
            {/* Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-amber-50/80 via-white to-orange-50/50 border-b border-amber-100 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 bg-amber-100/80 border border-amber-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                <Calculator className="w-3 h-3 text-amber-700" />
                                Costo Unitario Semanal
                            </span>
                            <span className="text-xs text-slate-500 font-medium">
                                {weeksWindow === 1
                                    ? `Semana ${weekLabel}`
                                    : `Promedio semanal de 4 semanas (hasta ${weekLabel})`}
                            </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-['Playfair_Display'] font-bold text-slate-900 flex items-center gap-2">
                            <Egg className="w-5 h-5 text-amber-600" />
                            <span>Costo de Producción por Huevo</span>
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Calculado con los gastos semanales de alimento, sueldos, cartones, vacunas y otros gastos dividido la postura promedio de la semana
                        </p>
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={fetchUnitCost}
                        disabled={isLoading}
                        className="h-9 px-3 rounded-xl border-amber-200 text-amber-900 bg-white hover:bg-amber-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                        <span>Actualizar</span>
                    </Button>
                </div>

                {/* Controls: Mode (1 week vs 4-week weekly average) + Week Navigator */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
                    <div className="inline-flex p-1 bg-amber-100/60 rounded-xl border border-amber-200/80 gap-1 self-start">
                        <button
                            type="button"
                            onClick={() => setWeeksWindow(1)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                weeksWindow === 1
                                    ? "bg-white text-amber-950 shadow-xs border border-amber-200"
                                    : "text-amber-900/70 hover:text-amber-950"
                            }`}
                        >
                            Semana elegida (7 días)
                        </button>
                        <button
                            type="button"
                            onClick={() => setWeeksWindow(4)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                weeksWindow === 4
                                    ? "bg-white text-amber-950 shadow-xs border border-amber-200"
                                    : "text-amber-900/70 hover:text-amber-950"
                            }`}
                            title="Promedia gastos y postura de las últimas 4 semanas por semana para suavizar compras grandes de alimento o sueldos mensuales"
                        >
                            Promedio semanal (últ. 4 sem.)
                        </button>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
                            <button
                                type="button"
                                onClick={() => handleStepWeek(-1)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition cursor-pointer"
                                title="Semana anterior"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="px-3 text-xs sm:text-sm font-bold text-slate-800 min-w-[175px] text-center flex items-center justify-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                {weekLabel}
                            </span>
                            <button
                                type="button"
                                onClick={() => handleStepWeek(1)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition cursor-pointer"
                                title="Semana siguiente"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={() => setAnchorMonday(getMonday(new Date()))}
                            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition cursor-pointer"
                        >
                            Esta semana
                        </button>
                    </div>
                </div>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 space-y-6">
                {error ? (
                    <div className="p-5 text-center bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm font-medium">
                        {error}
                    </div>
                ) : isLoading && !data ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-32 rounded-2xl bg-slate-100" />
                        ))}
                    </div>
                ) : data && computed ? (
                    <>
                        {/* Warning if no egg laying records exist for the chosen week */}
                        {data.production.recordedDaysCount === 0 && !computed.usingManual && (
                            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-start gap-2.5 text-xs text-amber-950">
                                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-bold">
                                            No hay postura registrada en el calendario para{" "}
                                            {weeksWindow === 1 ? "esta semana" : "estas 4 semanas"}.
                                        </p>
                                        <p className="text-amber-800 mt-0.5">
                                            Cargá los cajones/bandejas diarios en el calendario de Postura, o ingresá abajo una postura diaria promedio de prueba para simular el costo por huevo.
                                        </p>
                                    </div>
                                </div>
                                <Link href="/eggs" className="shrink-0">
                                    <Button
                                        size="sm"
                                        className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold h-8 px-3 cursor-pointer"
                                    >
                                        Ir a Postura →
                                    </Button>
                                </Link>
                            </div>
                        )}

                        {/* 3 Hero Unit Cost Cards: Huevo / Bandeja / Cajón */}
                        <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 transition-opacity ${isLoading ? "opacity-60" : "opacity-100"}`}>
                            {/* 1. Por Huevo */}
                            <div className="relative overflow-hidden rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50/90 via-white to-white p-5 shadow-xs">
                                <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
                                        Costo Unitario por Huevo
                                    </span>
                                    <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                                        <Egg className="w-4 h-4" />
                                    </div>
                                </div>
                                <p className="text-3xl font-black text-slate-900 tracking-tight">
                                    {computed.effectiveWeeklyEggs > 0
                                        ? formatUnitCurrency(computed.costPerEgg)
                                        : "—"}
                                    <span className="text-xs font-semibold text-slate-500 ml-1.5">
                                        / huevo
                                    </span>
                                </p>

                                <div className="mt-3 pt-2.5 border-t border-amber-200/70 text-[11px] space-y-1">
                                    {computed.hasSaleRef && computed.effectiveWeeklyEggs > 0 ? (
                                        <>
                                            <div className="flex justify-between text-slate-600">
                                                <span>Venta promedio:</span>
                                                <span className="font-bold text-slate-800">
                                                    {formatUnitCurrency(data.salesReference.avgSalePricePerEgg)}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-slate-600">Margen por huevo:</span>
                                                <span
                                                    className={`font-extrabold flex items-center gap-0.5 ${
                                                        (computed.marginPerEgg ?? 0) >= 0
                                                            ? "text-emerald-700"
                                                            : "text-rose-600"
                                                    }`}
                                                >
                                                    {(computed.marginPerEgg ?? 0) >= 0 ? (
                                                        <TrendingUp className="w-3 h-3" />
                                                    ) : (
                                                        <TrendingDown className="w-3 h-3" />
                                                    )}
                                                    {(computed.marginPerEgg ?? 0) >= 0 ? "+" : ""}
                                                    {formatUnitCurrency(computed.marginPerEgg || 0)}{" "}
                                                    {computed.marginPercent !== null
                                                        ? `(${computed.marginPercent.toFixed(0)}%)`
                                                        : ""}
                                                </span>
                                            </div>
                                        </>
                                    ) : (
                                        <p className="text-slate-500">
                                            Base: {formatCurrency(Math.round(computed.totalWeeklyCost))} ÷{" "}
                                            {formatNumber(computed.effectiveWeeklyEggs)} huevos/sem
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* 2. Por Bandeja / Maple (30 huevos) */}
                            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                                <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Costo por Bandeja (30 u.)
                                    </span>
                                    <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                                        <Box className="w-4 h-4" />
                                    </div>
                                </div>
                                <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                                    {computed.effectiveWeeklyEggs > 0
                                        ? formatCurrency(Math.round(computed.costPerCarton))
                                        : "—"}
                                    <span className="text-xs font-semibold text-slate-400 ml-1.5">
                                        / maple
                                    </span>
                                </p>
                                <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] space-y-1">
                                    {computed.hasSaleRef && computed.effectiveWeeklyEggs > 0 ? (
                                        <>
                                            <div className="flex justify-between text-slate-600">
                                                <span>Venta prom. bandeja:</span>
                                                <span className="font-bold text-slate-800">
                                                    {formatCurrency(Math.round(data.salesReference.avgSalePricePerCarton))}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-600">Ganancia por bandeja:</span>
                                                <span
                                                    className={`font-bold ${
                                                        (computed.marginPerCarton ?? 0) >= 0
                                                            ? "text-emerald-700"
                                                            : "text-rose-600"
                                                    }`}
                                                >
                                                    {(computed.marginPerCarton ?? 0) >= 0 ? "+" : ""}
                                                    {formatCurrency(Math.round(computed.marginPerCarton || 0))}
                                                </span>
                                            </div>
                                        </>
                                    ) : (
                                        <p className="text-slate-500">
                                            Equivalente a 30 huevos producidos
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* 3. Por Cajón (360 huevos / 12 bandejas) */}
                            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                                <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Costo por Cajón (360 u.)
                                    </span>
                                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                                        <Layers className="w-4 h-4" />
                                    </div>
                                </div>
                                <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                                    {computed.effectiveWeeklyEggs > 0
                                        ? formatCurrency(Math.round(computed.costPerBox))
                                        : "—"}
                                    <span className="text-xs font-semibold text-slate-400 ml-1.5">
                                        / cajón
                                    </span>
                                </p>
                                <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] space-y-1">
                                    {computed.hasSaleRef && computed.effectiveWeeklyEggs > 0 ? (
                                        <>
                                            <div className="flex justify-between text-slate-600">
                                                <span>Venta prom. cajón:</span>
                                                <span className="font-bold text-slate-800">
                                                    {formatCurrency(Math.round(data.salesReference.avgSalePricePerBox))}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-600">Ganancia por cajón:</span>
                                                <span
                                                    className={`font-bold ${
                                                        (computed.marginPerBox ?? 0) >= 0
                                                            ? "text-emerald-700"
                                                            : "text-rose-600"
                                                    }`}
                                                >
                                                    {(computed.marginPerBox ?? 0) >= 0 ? "+" : ""}
                                                    {formatCurrency(Math.round(computed.marginPerBox || 0))}
                                                </span>
                                            </div>
                                        </>
                                    ) : (
                                        <p className="text-slate-500">
                                            Equivalente a 12 bandejas (360 huevos)
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Middle Grid: Formula / Postura Promedio + Rubros Breakdown */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                            {/* Left: Rubros Breakdown with toggle switches */}
                            <div className="lg:col-span-7 bg-slate-50/70 rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
                                <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">
                                            Composición del Costo Semanal por Rubro
                                        </h3>
                                        <p className="text-[11px] text-slate-500">
                                            Podés tildar o destildar rubros para recalcular al instante
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                                            Gasto semanal
                                        </span>
                                        <span className="text-sm font-extrabold text-rose-600">
                                            {formatCurrency(Math.round(computed.totalWeeklyCost))}
                                        </span>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    {computed.rows.map((row) => {
                                        const meta = RUBRO_META[row.key] || RUBRO_META.other;
                                        const Icon = meta.icon;
                                        return (
                                            <div
                                                key={row.key}
                                                className={`p-2.5 rounded-xl border transition-all ${
                                                    row.included
                                                        ? "bg-white border-slate-200/90"
                                                        : "bg-slate-100/60 border-slate-200/50 opacity-65"
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2 text-xs">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleKey(row.key)}
                                                        className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                                                    >
                                                        {row.included ? (
                                                            <CheckSquare className="w-4 h-4 text-amber-600 shrink-0" />
                                                        ) : (
                                                            <Square className="w-4 h-4 text-slate-400 shrink-0" />
                                                        )}
                                                        <span
                                                            className={`w-6 h-6 rounded-lg ${meta.bgBadge} ${meta.textBadge} flex items-center justify-center shrink-0`}
                                                        >
                                                            <Icon className="w-3.5 h-3.5" />
                                                        </span>
                                                        <div className="min-w-0">
                                                            <span className="font-bold text-slate-800 block truncate">
                                                                {row.label}
                                                            </span>
                                                            {row.key === "chickens" && (
                                                                <span className="text-[10px] text-slate-500">
                                                                    Excluido por defecto (inversión de plantel)
                                                                </span>
                                                            )}
                                                        </div>
                                                    </button>

                                                    <div className="text-right shrink-0">
                                                        <p className="font-extrabold text-slate-900">
                                                            {formatCurrency(Math.round(row.weeklyAmount))}
                                                            <span className="text-[10px] font-medium text-slate-400">
                                                                {" "}
                                                                / sem
                                                            </span>
                                                        </p>
                                                        {row.included && computed.effectiveWeeklyEggs > 0 && (
                                                            <p className="text-[11px] font-bold text-amber-700">
                                                                {formatUnitCurrency(row.perEgg)} / huevo{" "}
                                                                <span className="text-slate-400 font-medium">
                                                                    ({row.share.toFixed(0)}%)
                                                                </span>
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                                {row.included && row.weeklyAmount > 0 && (
                                                    <div className="mt-2 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full rounded-full transition-all duration-500 ${meta.barColor}`}
                                                            style={{
                                                                width: `${Math.min(100, Math.max(2, row.share))}%`,
                                                            }}
                                                        />
                                                    </div>
                                                )}

                                                {row.included &&
                                                    row.subCategories &&
                                                    row.subCategories.length > 0 && (
                                                        <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
                                                            {row.subCategories.map((sub) => (
                                                                <span
                                                                    key={sub.name}
                                                                    className="text-[10px] font-semibold bg-slate-50 border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md"
                                                                >
                                                                    {sub.name}: {formatCurrency(Math.round(sub.weekly))}/sem
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                            </div>
                                        );
                                    })}
                                </div>

                                <p className="text-[11px] text-slate-500 flex items-start gap-1.5 pt-1">
                                    <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                    <span>
                                        La compra de huevos para reventa se excluye automáticamente para reflejar únicamente el costo real de producir tus propios huevos.
                                        {weeksWindow === 1 &&
                                            " Si compraste alimento para varias semanas o pagaste sueldos del mes, probá la pestaña 'Promedio semanal (últ. 4 sem.)'."}
                                    </span>
                                </p>
                            </div>

                            {/* Right: Postura Promedio de la Semana + Manual Simulator */}
                            <div className="lg:col-span-5 flex flex-col gap-4">
                                <div className="bg-amber-50/50 rounded-2xl border border-amber-200/80 p-4 sm:p-5 space-y-3.5">
                                    <div className="flex items-center justify-between border-b border-amber-200/60 pb-2.5">
                                        <div className="flex items-center gap-2">
                                            <Egg className="w-4 h-4 text-amber-600" />
                                            <h3 className="text-sm font-bold text-slate-900">
                                                Postura Promedio de la Semana
                                            </h3>
                                        </div>
                                        <span className="text-[11px] font-bold text-amber-900 bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md">
                                            {data.production.recordedDaysCount}/{data.range.totalDaysInPeriod} días
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div className="bg-white rounded-xl border border-amber-200/70 p-3">
                                            <span className="text-[10px] font-bold uppercase text-slate-500 block">
                                                Promedio Diario
                                            </span>
                                            <p className="text-base font-black text-amber-700 mt-0.5">
                                                {formatNumber(Number(computed.effectiveDailyBoxes.toFixed(2)))} caj.
                                            </p>
                                            <p className="text-[11px] text-slate-500">
                                                {formatNumber(computed.effectiveDailyEggs)} huevos / día
                                            </p>
                                        </div>

                                        <div className="bg-white rounded-xl border border-amber-200/70 p-3">
                                            <span className="text-[10px] font-bold uppercase text-slate-500 block">
                                                Postura Semanal (×7)
                                            </span>
                                            <p className="text-base font-black text-slate-900 mt-0.5">
                                                {formatNumber(Number(computed.effectiveWeeklyBoxes.toFixed(2)))} caj.
                                            </p>
                                            <p className="text-[11px] text-slate-500">
                                                {formatNumber(computed.effectiveWeeklyEggs)} huevos / sem
                                            </p>
                                        </div>
                                    </div>

                                    {data.production.activeChickensCount > 0 && (
                                        <div className="bg-white/80 rounded-xl border border-amber-200/60 px-3 py-2 flex items-center justify-between text-xs">
                                            <span className="text-slate-600 flex items-center gap-1.5">
                                                <Bird className="w-3.5 h-3.5 text-amber-600" />
                                                Plantel en granja ({formatNumber(data.production.activeChickensCount)} aves):
                                            </span>
                                            <span className="font-extrabold text-amber-800">
                                                {data.production.layingRatePercent}% postura
                                            </span>
                                        </div>
                                    )}

                                    {/* Optional Simulator Input */}
                                    <div className="pt-2 border-t border-amber-200/60 space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[11px] font-bold text-slate-700">
                                                Simular postura diaria manual (cajones/día):
                                            </label>
                                            {computed.usingManual && (
                                                <button
                                                    type="button"
                                                    onClick={() => setManualDailyBoxes("")}
                                                    className="text-[10px] font-bold text-amber-800 hover:underline cursor-pointer"
                                                >
                                                    Usar real del calendario
                                                </button>
                                            )}
                                        </div>
                                        <input
                                            type="number"
                                            step="0.25"
                                            min="0"
                                            value={manualDailyBoxes}
                                            onChange={(e) => setManualDailyBoxes(e.target.value)}
                                            placeholder={`Automático: ${data.production.avgDailyBoxes} cajones/día`}
                                            className="w-full h-9 px-3 text-xs font-semibold text-slate-900 bg-white border border-amber-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                                        />
                                        {computed.usingManual && (
                                            <p className="text-[10px] text-amber-800 font-semibold">
                                                Modo simulación activo ({manualDailyBoxes} cajones/día × 7 días).
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* 8-Week Unit Cost Evolution Mini Chart */}
                                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 flex-1">
                                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                        <div className="flex items-center gap-2">
                                            <BarChart3 className="w-4 h-4 text-amber-600" />
                                            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                                                Evolución Costo / Huevo (Últ. 8 Semanas)
                                            </h3>
                                        </div>
                                    </div>

                                    {data.weeklyHistory.every((w) => w.costPerEgg === 0) ? (
                                        <div className="py-8 text-center text-xs text-slate-400">
                                            Aún no hay suficientes semanas con gastos y postura para graficar.
                                        </div>
                                    ) : (
                                        <div className="w-full h-[175px]">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={data.weeklyHistory}>
                                                    <CartesianGrid
                                                        strokeDasharray="3 3"
                                                        stroke="#f1f5f9"
                                                        vertical={false}
                                                    />
                                                    <XAxis
                                                        dataKey="label"
                                                        tick={{ fill: "#64748b", fontSize: 10 }}
                                                        axisLine={{ stroke: "#e2e8f0" }}
                                                        tickLine={false}
                                                    />
                                                    <YAxis
                                                        tick={{ fill: "#64748b", fontSize: 10 }}
                                                        axisLine={{ stroke: "#e2e8f0" }}
                                                        tickLine={false}
                                                        tickFormatter={(v) => `$${v}`}
                                                        width={42}
                                                    />
                                                    <Tooltip content={<UnitCostTooltip />} />
                                                    <Bar
                                                        dataKey="costPerEgg"
                                                        radius={[5, 5, 0, 0]}
                                                        name="Costo por Huevo"
                                                    >
                                                        {data.weeklyHistory.map((entry) => (
                                                            <Cell
                                                                key={entry.weekStart}
                                                                fill={
                                                                    entry.weekStart === currentWeekKey
                                                                        ? "#d97706"
                                                                        : "#fcd34d"
                                                                }
                                                            />
                                                        ))}
                                                    </Bar>
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </>
                ) : null}
            </div>
        </div>
    );
}
