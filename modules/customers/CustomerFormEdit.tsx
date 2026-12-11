'use client'

import React, { forwardRef, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import Cookies from "js-cookie"; 

import { ClientDAO, FarmDAO } from "@/types/Api";
import Input from "@/components/atoms/Input";
import { updateCustomer } from "@/request/users";
import CustomButton from "@/components/atoms/CustomButton";
import { customertEditSchema } from "@/schemes/customerEditScheme";
import FarmFields, { FarmFormData } from "./FarmFields";

// Los datos importados pueden traer campos vacíos: el formulario los muestra en blanco
const toFormFarm = (farm: FarmDAO): FarmFormData => ({
    id: farm.id,
    name: farm.name ?? "",
    vereda: farm.vereda ?? "",
    totalHectares: (farm.totalHectares ?? "") as number,
    coffeeHectares: (farm.coffeeHectares ?? "") as number,
    coffeeTrees: (farm.coffeeTrees ?? "") as number,
});

// Forma comparable de una finca (los inputs numéricos pueden venir como string)
type FarmPayload = Omit<FarmFormData, "id">;
const toFarmPayload = ({ name, vereda, totalHectares, coffeeHectares, coffeeTrees }: FarmFormData): FarmPayload => ({
    name, vereda, totalHectares, coffeeHectares, coffeeTrees,
});
const farmKey = (farm: FarmPayload) => JSON.stringify([
    String(farm.name ?? "").trim(),
    String(farm.vereda ?? "").trim(),
    farm.totalHectares === ("" as unknown as number) || farm.totalHectares == null ? null : Number(farm.totalHectares),
    farm.coffeeHectares === ("" as unknown as number) || farm.coffeeHectares == null ? null : Number(farm.coffeeHectares),
    farm.coffeeTrees === ("" as unknown as number) || farm.coffeeTrees == null ? null : Number(farm.coffeeTrees),
]);
const sameFarms = (a: FarmPayload[], b: FarmPayload[]) =>
    a.length === b.length && a.every((farm, i) => farmKey(farm) === farmKey(b[i]));

// 1. Agregamos los campos al tipo de datos del formulario
type CustomerFormData = {
    id?: string;
    identification: string; 
    firstName: string;
    middleName?: string;  // Nuevo
    lastName: string;
    secondLastName?: string; // Nuevo
    phone?: string;
    birthDate: string;
    farms: FarmFormData[];
};

// 2. Actualizamos la interfaz de las Props para que coincida con lo que envías desde la tabla
interface CustomerFormProps {
    client?: {    
        id?: string;
        identification: string; 
        firstName: string;
        middleName?: string; // Nuevo
        lastName: string;
        secondLastName?: string; // Nuevo
        phone?: string;
        birthDate?: string;
        farms?: FarmDAO[];
    };
    onSuccess?: () => void; 
    onClose?: () => void;
}

const CustomerFormEdit = forwardRef<HTMLFormElement, CustomerFormProps>(({ onSuccess, client }, ref) => {
    const t = useTranslations("customerEdit");
    const editCustomerSchema = customertEditSchema(t); 

    const {
        register,
        control,
        handleSubmit,
        reset, 
        formState: { errors, isSubmitting },
    } = useForm<CustomerFormData>({
        resolver: zodResolver(editCustomerSchema),
        defaultValues: { farms: [] },
    }); 

    // 3. Cargamos los valores iniciales cuando se abre el modal
    useEffect(() => {
        if (client) {
            // Suponiendo que el prefijo de identificación se maneja igual
            const formattedIdentification = client.identification.includes('-') 
                ? client.identification.split('-')[1] 
                : client.identification;

            // reset (no setValue) para que useFieldArray reciba la lista de fincas
            reset({
                id: client.id,
                identification: formattedIdentification,
                firstName: client.firstName,
                middleName: client.middleName || "",
                lastName: client.lastName,
                secondLastName: client.secondLastName || "",
                phone: client.phone || "",
                // El backend puede devolver la fecha en ISO; el input date necesita YYYY-MM-DD
                birthDate: client.birthDate ? client.birthDate.slice(0, 10) : "",
                farms: (client.farms ?? []).map(toFormFarm),
            });
        } else {
            reset({ farms: [] });
        }
    }, [client, reset]);      

    const onSubmit = async (data: CustomerFormData) => {
        if (!client?.id) {
            alert(t("alerts.noClientId"));
            return;
        }
    
        // El backend reemplaza todas las fincas cuando recibe `farms`:
        // solo se envían si cambiaron, para no tocarlas al editar otros datos.
        const originalFarms = (client.farms ?? []).map(toFormFarm).map(toFarmPayload);
        const newFarms = data.farms.map(toFarmPayload);
        const farmsChanged = !sameFarms(originalFarms, newFarms);

        if (farmsChanged && originalFarms.length > 0 && newFarms.length === 0) {
            const ok = window.confirm(t("alerts.confirmRemoveAllFarms", { count: originalFarms.length }));
            if (!ok) return;
        }

        try {
            // 4. Enviamos el objeto al backend (fincas solo si cambiaron)
            const requestBody: ClientDAO = {
                id: client.id,
                tenantId: "", // El backend suele tomar esto del token
                identification: data.identification,
                firstName: data.firstName,
                middleName: data.middleName,
                lastName: data.lastName,
                secondLastName: data.secondLastName,
                phone: data.phone || "",
                birthDate: data.birthDate,
                ...(farmsChanged ? { farms: newFarms } : {}),
            };
    
            const response = await updateCustomer(requestBody, client.id);
    
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || t("alerts.updateError"));
            }
    
            alert(t("alerts.updateSuccess"));
            if (onSuccess) onSuccess();
            
        } catch (error) {
            console.error("Error en onSubmit:", error);
            alert(error instanceof Error ? error.message : t("alerts.updateError"));
        }
    };
    

    return (
        <form ref={ref} onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4"> 
            {client?.id && (
                <div className="col-span-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest block mb-1" style={{ color: "rgba(255,255,255,0.4)" }}>{t("fields.id")}</label>
                    <Input 
                        value={client.id}
                        type="text" 
                        disabled={true}
                    />
                </div>
            )}

            <div>
                <label className="text-[10px] font-bold uppercase tracking-widest block mb-1" style={{ color: "rgba(255,255,255,0.4)" }}>{t("fields.identification")}*</label>
                <Input 
                    type="text" 
                    {...register("identification")} 
                    disabled={!!client?.id} 
                />
                {errors.identification && <p className="text-red-500 text-xs">{errors.identification.message}</p>}
            </div>

            {/* Fila: Nombre y Segundo Nombre */}
            <div>
                <label className="text-[10px] font-bold uppercase tracking-widest block mb-1" style={{ color: "rgba(255,255,255,0.4)" }}>{t("fields.firstName")}*</label>
                <Input type="text" {...register("firstName")} />
                {errors.firstName && <p className="text-red-500 text-xs">{errors.firstName.message}</p>}
            </div>

            <div>
                <label className="text-[10px] font-bold uppercase tracking-widest block mb-1" style={{ color: "rgba(255,255,255,0.4)" }}>Segundo Nombre</label>
                <Input type="text" {...register("middleName")} />
            </div>

            {/* Fila: Apellido y Segundo Apellido */}
            <div>
                <label className="text-[10px] font-bold uppercase tracking-widest block mb-1" style={{ color: "rgba(255,255,255,0.4)" }}>{t("fields.lastName")}*</label>
                <Input type="text" {...register("lastName")} />
                {errors.lastName && <p className="text-red-500 text-xs">{errors.lastName.message}</p>}
            </div>

            <div>
                <label className="text-[10px] font-bold uppercase tracking-widest block mb-1" style={{ color: "rgba(255,255,255,0.4)" }}>Segundo Apellido</label>
                <Input type="text" {...register("secondLastName")} />
            </div>

            <div>
                <label className="text-[10px] font-bold uppercase tracking-widest block mb-1" style={{ color: "rgba(255,255,255,0.4)" }}>Teléfono</label>
                <Input type="text" {...register("phone")} />
                {errors.phone && <p className="text-red-500 text-xs">{errors.phone.message}</p>}
            </div>

            <div>
                <label className="text-[10px] font-bold uppercase tracking-widest block mb-1" style={{ color: "rgba(255,255,255,0.4)" }}>Fecha de Nacimiento*</label>
                <Input type="date" {...register("birthDate")} />
                {errors.birthDate && <p className="text-red-500 text-xs">{errors.birthDate.message}</p>}
            </div>

            {/* Fincas del cliente */}
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            <FarmFields control={control as any} register={register as any} errors={errors as any} />

            <div className="col-span-2 flex justify-end gap-2 mt-4">
                <CustomButton text={t("buttons.close")} variant="ghost" typeButton="button" onClickButton={onSuccess}  />
                <CustomButton
                    text={isSubmitting ? t("buttons.processing") : t("buttons.update")}
                    variant="primary"
                    typeButton="submit"
                />
            </div>
        </form>
    );
});

CustomerFormEdit.displayName = "CustomerFormEdit";
export default CustomerFormEdit;