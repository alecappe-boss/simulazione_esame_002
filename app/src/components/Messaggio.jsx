import { Alert, AlertDescription } from "@/components/ui/alert";

function Messaggio({ tipo, testo }) {
    if (!testo) {
        return null;
    }

    if (tipo === "errore") {
        return (
            <Alert variant="destructive">
                <AlertDescription className="text-destructive">{testo}</AlertDescription>
            </Alert>
        )
    } else {
        return (
            <Alert className="border-green-300 bg-green-50 text-green-800">
                <AlertDescription className="text-green-800">{testo}</AlertDescription>
            </Alert>
        )
    }
}

export default Messaggio;
