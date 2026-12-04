"use client";

import { BalancesCard } from "@/components/balances-card";
import { Scale } from "lucide-react";

export default function BalancesPage() {
    return (
        <div className="space-y-6 max-w-6xl mx-auto pb-12">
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
                    Consultá ingresos, gastos por rubro, caja real y rentabilidad por semana, mes o fechas a elección
                </p>
            </div>

            <BalancesCard compact={false} />
        </div>
    );
}
