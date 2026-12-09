import { Label } from "@/components/ui/label";

// Etichetta + campo uno sopra l'altro. L'id deve essere lo stesso del campo.
function Campo({ etichetta, id, children }) {
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{etichetta}</Label>
            {children}
        </div>
    )
}

export default Campo;
