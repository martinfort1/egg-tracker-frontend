"use client";

import { BalancesCard } from "@/components/balances-card";
import { WeeklyEggCostCard } from "@/components/weekly-egg-cost-card";
import { Scale, Egg } from "lucide-react";

export default function BalancesPage() {
    return (
        <div className="space-y-8 max-w-6xl mx-auto pb-12">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                            <Scale className="w-3 h-3 text-emerald-600" />
                            Finanzas y Rentabilidad
                        </span>
                        <span className="text-xs text-slate-400">Huevos NOA</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-['Playfair_Display'] font-semibold text-slate-900">
                        Balances Financieros
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Consultá ingresos, gastos por rubro, caja real, rentabilidad y costo unitario semanal por huevo
                    </p>
                </div>

                <a
                    href="#costo-huevo"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold text-xs shadow-2xs transition self-start sm:self-auto"
                >
                    <Egg className="w-4 h-4 text-amber-600" />
                    <span>Costo Unitario por Huevo ↓</span>
                </a>
            </div>

            <BalancesCard compact={false} />

            <WeeklyEggCostCard />
        </div>
    );
}
