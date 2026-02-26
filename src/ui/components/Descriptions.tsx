import { useCustomization } from "../context/CustomizationContext";

const descriptionsContent = {
    small: {
        title: "Fino a 3 anni – Small",
        description: "Parte come libreria montessoriana, con 3 ripiani, bassa, accessibile e stabile. Progettata per favorire l'autonomia, permette ai più piccoli di scegliere i propri libri in totale libertà, creando un rituale di lettura quotidiano"
    },
    medium: {
        title: "Da 3 a 6 anni – Medium",
        description: "L'evoluzione naturale della Small: con 5 ripiani, accoglie una collezione di libri e giochi. Sostenibilità unica: se possiedi già un letto Nabè, puoi trasformare le sponde nella struttura della libreria grazie al nostro kit evolutivo."
    },
    large: {
        title: "6 anni e oltre – Large",
        description: "Una libreria da grandi: ampia, capiente e luminosa. Può nascere dall'unione dei moduli precedenti, grazie al kit evolutivo, o essere acquistata completa, garantendo continuità agli arredi e valore al percorso di crescita."
    }
}
const Descriptions = () => {
    const { selectedLibrary } = useCustomization();


    return (
        <p className="text-sm">
            <b>{descriptionsContent[selectedLibrary].title}</b><br />
            {descriptionsContent[selectedLibrary].description}
        </p>
    );
}

export default Descriptions;