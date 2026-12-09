// Da "2026-07-06" a "06/07/2026"
export function formattaData(data) {
    if (!data) {
        return "-";
    }
    return data.split("-").reverse().join("/");
}

// Da "2026-07" a "07/2026"
export function formattaMese(mese) {
    return mese.split("-").reverse().join("/");
}
