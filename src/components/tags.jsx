const Tags = ({ items }) => (
    <ul className="chips">
        {items.map((tag) => <li className="chip" key={tag}>{tag}</li>)}
    </ul>
)

export default Tags
