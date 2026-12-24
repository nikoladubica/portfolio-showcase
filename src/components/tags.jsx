const Tags = ({ items }) => (
    <ul className="flex flex-wrap gap-2">
        {items.map((tag) => <li className="tag" key={tag}>{tag}</li>)}
    </ul>
)

export default Tags
