'use client'

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";

import CustomerForm from "./CustomerForm";
import CustomerFormEdit from "./CustomerFormEdit";
import Toolbar from "@/components/organisms/ToolBar";
import EmptyState from '@/components/molecules/EmptyState';
import TableFilter from "@/components/molecules/TableFilter";
import CustomTable from "@/components/organisms/CustomTable";
import SearchBarUniversal from "@/components/molecules/SearchBar";
import { getCustomersPage, deleteCustomers } from "@/request/users";
import CustomModalNoButton from "@/components/organisms/CustomModalNoButton";
import { usePaginatedFetch } from "@/hooks/usePaginatedFetch";
import { ClientDAO } from "@/types/Api";

const PAGE_SIZE = 10;

// Texto de la tabla: nombres de fincas y veredas (sin repetir) separados por " / "
const joinUnique = (values: (string | null | undefined)[]) =>
    Array.from(new Set(values.filter((v): v is string => !!v && v.trim() !== ""))).join(" / ");

// Columna de la tabla -> campo por el que ordena el servidor
const SORT_FIELDS: Record<string, string> = {
    identification: "identification",
    "first name": "firstName",
    "middle name": "middleName",
    "last name": "lastName",
    "second last name": "secondLastName",
    phone: "phone",
};

const formatClient = (client: ClientDAO) => ({
    id: client.id,
    identification: client.identification,
    "first name": client.firstName,
    "middle name": client.middleName || "",
    "last name": client.lastName,
    "second last name": client.secondLastName || "",
    phone: client.phone || "",
    "birth date": client.birthDate || "",
    "farm name": joinUnique((client.farms ?? []).map((farm) => farm.name)),
    "farm vereda": joinUnique((client.farms ?? []).map((farm) => farm.vereda)),
});

export default function ScreenCustomers() {
    const router = useRouter();
    const t = useTranslations("customers");
    const locale = useLocale();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [currentClient, setCurrentClient] = useState<ClientDAO | null>(null);
    const [currentSort, setCurrentSort] = useState<{ field: string, direction: 'asc' | 'desc' } | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    // Término que se envía al servidor: espera a que el usuario deje de escribir
    const [search, setSearch] = useState("");

    useEffect(() => {
        const term = searchTerm.trim();
        const timer = setTimeout(() => setSearch(term.length >= 2 ? term : ""), 400);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Búsqueda, orden y paginación se resuelven en el servidor (10 por página)
    const fetchPage = useCallback(
        (page: number, limit: number) => getCustomersPage({
            page,
            limit,
            search: search || undefined,
            sortBy: currentSort ? SORT_FIELDS[currentSort.field] : undefined,
            sortDir: currentSort?.direction,
        }),
        [search, currentSort],
    );

    const {
        data: rawClients, loading: isLoading, error, page, totalPages, total, goToPage, refresh,
    } = usePaginatedFetch<ClientDAO>(fetchPage, PAGE_SIZE, [search, currentSort]);

    const clients = rawClients.map(formatClient);

    const handleSort = useCallback((field: string, direction: 'asc' | 'desc') => {
        setCurrentSort({ field, direction });
    }, []);

    // Edición: usa el cliente original para conservar sus fincas
    const handleEditClient = (clientId: string) => {
        const clientToEdit = rawClients.find(client => client.id === clientId);
        if (clientToEdit) {
            setCurrentClient(clientToEdit);
            setIsModalOpen(true);
        }
    };

    const handleViewClient = (clientId: string) => {
        router.push(`/${locale}/users/customers/${clientId}`);
    };

    const handleDeleteClient = (clientId: string) => {
        deleteCustomers(clientId)
            .then(() => {
                // Si era el último de la página, volver a la anterior
                if (rawClients.length === 1 && page > 1) goToPage(page - 1);
                else refresh();
            })
            .catch((err) => {
                console.error("Error al eliminar cliente:", err);
            });
    };

    const tableHeaders = [
        { label: t("table.id"), key: "id"},
        { label: t("table.identification"), key: "identification"},
        { label: t("table.firstName"), key: "first name"},
        { label: "Segundo Nombre", key: "middle name"},
        { label: t("table.lastName"), key: "last name"},
        { label: "Segundo Apellido", key: "second last name"},
        { label: 'Teléfono', key: "phone"},
        { label: "Finca", key: "farm name"},
        { label: "Vereda", key: "farm vereda"},
    ];
    // Solo se ofrecen para ordenar las columnas que el servidor sabe ordenar
    const sortableHeaders = tableHeaders.filter((h) => h.key in SORT_FIELDS);

    const showNoResults = !isLoading && !error && search !== "" && total === 0;

    return (
        <div className="container mx-auto">
            <Toolbar
                title={t("title")}
                onAddNew={() => setIsAddModalOpen(true)}
            />

            <CustomModalNoButton
                isOpen={isAddModalOpen}
                onClose={() => {
                    setIsAddModalOpen(false);
                    refresh();
                }}
                title={t("add")}
            >
                <CustomerForm
                    onSuccess={() => {
                        setIsAddModalOpen(false);
                        refresh();
                    }}
                />
            </CustomModalNoButton>

            <div className="flex justify-between items-center mb-4 mt-4">
                <div className="w-72">
                    <SearchBarUniversal
                        remote={false}
                        showResults={false}
                        placeholder="Buscar por nombre, cédula, finca..."
                        searchType="clients"
                        onSearchTermChange={setSearchTerm}
                    />
                </div>
                <TableFilter
                    headers={sortableHeaders}
                    onSort={handleSort}
                />
            </div>

            {isLoading && (
                <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: "rgba(74,127,255,0.6)" }}>{t("loading")}</p>
            )}
            {error && (
                <p className="text-xs font-bold mb-2 text-red-400">Error al cargar clientes: {error}</p>
            )}

            {showNoResults ? (
                <EmptyState
                    message={t("noResults")}
                    searchTerm={search}
                />
            ) : (
                <CustomTable
                    title={t("listTitle")}
                    headers={tableHeaders}
                    options={true}
                    data={clients}
                    contextType="clients"
                    customActions={{
                        edit: handleEditClient,
                        view: handleViewClient,
                        delete: handleDeleteClient,
                    }}
                    serverPagination={{
                        currentPage: page,
                        totalPages,
                        total,
                        onPageChange: goToPage,
                        loading: isLoading,
                    }}
                />
            )}

            <CustomModalNoButton
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setTimeout(() => refresh(), 0);
                }}
                title={t("edit")}
            >
                <CustomerFormEdit
                    client={currentClient ? {
                        id: currentClient.id,
                        identification: currentClient.identification,
                        firstName: currentClient.firstName,
                        middleName: currentClient.middleName || "",
                        lastName: currentClient.lastName,
                        secondLastName: currentClient.secondLastName || "",
                        phone: currentClient.phone || "",
                        birthDate: currentClient.birthDate,
                        farms: currentClient.farms ?? [],
                    } : undefined}
                    onSuccess={() => {
                        refresh();
                        setIsModalOpen(false);
                    }}
                />
            </CustomModalNoButton>
        </div>
    );
}
