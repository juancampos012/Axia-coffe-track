'use client'

import React from "react";
import { Control, FieldErrors, UseFormRegister, useFieldArray } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";

import Input from "@/components/atoms/Input";

export type FarmFormData = {
    id?: string;
    name: string;
    vereda: string;
    totalHectares: number;
    coffeeHectares: number;
    coffeeTrees: number;
};

export const emptyFarm = (): FarmFormData => ({
    name: "",
    vereda: "",
    totalHectares: "" as unknown as number,
    coffeeHectares: "" as unknown as number,
    coffeeTrees: "" as unknown as number,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FormWithFarms = { farms: FarmFormData[] } & Record<string, any>;

interface FarmFieldsProps {
    control: Control<FormWithFarms>;
    register: UseFormRegister<FormWithFarms>;
    errors: FieldErrors<FormWithFarms>;
}

const labelClass = "text-[10px] font-bold uppercase tracking-widest block mb-1";
const labelStyle = { color: "rgba(255,255,255,0.4)" };

// Lista editable de fincas del cliente (puede quedar vacía)
export default function FarmFields({ control, register, errors }: FarmFieldsProps) {
    const { fields, append, remove } = useFieldArray({ control, name: "farms" });
    const farmErrors = errors.farms as FieldErrors<FarmFormData>[] | undefined;
    const rootError = (errors.farms as { message?: string; root?: { message?: string } } | undefined);

    return (
        <div className="col-span-2 flex flex-col gap-4">
            {fields.map((field, index) => {
                const e = farmErrors?.[index];
                return (
                    <div
                        key={field.id}
                        className="grid grid-cols-2 gap-4 p-4 rounded-2xl"
                        style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(30,60,139,0.25)" }}
                    >
                        <div className="col-span-2 flex justify-between items-center">
                            <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "rgba(74,127,255,0.8)" }}>
                                Finca {index + 1}
                            </span>
                            <button
                                type="button"
                                onClick={() => remove(index)}
                                className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest"
                                style={{ color: "rgba(239,68,68,0.8)" }}
                            >
                                <Trash2 size={12} /> Quitar
                            </button>
                        </div>

                        <div>
                            <label className={labelClass} style={labelStyle}>Nombre de la Finca*</label>
                            <Input placeholder="Ej: La Esperanza" {...register(`farms.${index}.name`)} />
                            {e?.name && <p className="text-red-500 text-xs">{e.name.message}</p>}
                        </div>

                        <div>
                            <label className={labelClass} style={labelStyle}>Vereda de la Finca*</label>
                            <Input placeholder="Ingrese la vereda" {...register(`farms.${index}.vereda`)} />
                            {e?.vereda && <p className="text-red-500 text-xs">{e.vereda.message}</p>}
                        </div>

                        <div>
                            <label className={labelClass} style={labelStyle}>Hectáreas Totales*</label>
                            <Input type="number" step="0.01" min="0" {...register(`farms.${index}.totalHectares`)} />
                            {e?.totalHectares && <p className="text-red-500 text-xs">{e.totalHectares.message}</p>}
                        </div>

                        <div>
                            <label className={labelClass} style={labelStyle}>Hectáreas en Café*</label>
                            <Input type="number" step="0.01" min="0" {...register(`farms.${index}.coffeeHectares`)} />
                            {e?.coffeeHectares && <p className="text-red-500 text-xs">{e.coffeeHectares.message}</p>}
                        </div>

                        <div>
                            <label className={labelClass} style={labelStyle}>Número de Árboles de Café*</label>
                            <Input type="number" step="1" min="0" {...register(`farms.${index}.coffeeTrees`)} />
                            {e?.coffeeTrees && <p className="text-red-500 text-xs">{e.coffeeTrees.message}</p>}
                        </div>
                    </div>
                );
            })}

            {(rootError?.message || rootError?.root?.message) && (
                <p className="text-red-500 text-xs">{rootError?.message || rootError?.root?.message}</p>
            )}

            <button
                type="button"
                onClick={() => append(emptyFarm())}
                className="self-start flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest"
                style={{ border: "1px dashed rgba(74,127,255,0.4)", color: "rgba(74,127,255,0.9)" }}
            >
                <Plus size={14} /> Agregar finca
            </button>
        </div>
    );
}
