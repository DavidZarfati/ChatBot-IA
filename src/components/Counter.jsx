import { useState } from "react"

export default function Counter({ children }) {
    const [counter, setCounter] = useState(0)

    function incrementaCounter() {
        setCounter(counter => counter + 1);
        setCounter(counter => counter + 1);
        setCounter(counter => counter + 1);
    }

    return (
        <>
            <div>
                <button onClick={incrementaCounter}>+</button>
                <h2>{counter}</h2>
                {children}
            </div>
        </>
    )
}