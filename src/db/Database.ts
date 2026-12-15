import Sqlite, { type Database as SqliteInstance } from 'better-sqlite3';

export interface UrlRow {
    id: number;
    short_code: string;
    original_url: string;
    clicks: number;
    created_at: string;

}

export class Database {
    private readonly db: SqliteInstance;
    private readonly expectedSchema: Record<string, { type: string; definition: string }> = {
        id: { type: 'INTEGER', definition: 'INTEGER' },
        short_code: { type: 'TEXT', definition: 'TEXT' },
        original_url: { type: 'TEXT', definition: 'TEXT' },
        clicks: { type: 'INTEGER', definition: 'INTEGER DEFAULT 0' },
        created_at: { type: 'DATETIME', definition: 'DATETIME' },
    };

    constructor(dbPath: string = "urls.db"){
        this.db = new Sqlite(dbPath)
    }

    public init(){
        const columns = this.db.pragma('table_info(urls)') as Array<{ name: string; type: string }>;
        const currentNames = columns.map((col) => col.name);
        // verify if database(.db) file is an empty file
        if (currentNames.length === 0) {
            this.createTable();
            return;
        }

        const expectedNames = Object.keys(this.expectedSchema);
        const missing = expectedNames.filter((name) => !currentNames.includes(name));

        // add missing columns without deleting any data
        for (const name of missing) {
            const definition = this.expectedSchema[name].definition;
            console.warn(`Colonne manquante '${name}' dans la table 'urls' : ajout en cours.`);
            this.db.exec(`ALTER TABLE urls ADD COLUMN ${name} ${definition}`);
        }

        // warn about unexpected columns
        for (const name of currentNames) {
            if (!expectedNames.includes(name)) {
                console.warn(`Colonne inattendue '${name}' dans la table 'urls' : données conservées.`);
            }
        }

        // warn about columns with an unexpected type
        for (const col of columns) {
            const expected = this.expectedSchema[col.name];
            if (expected && col.type.toUpperCase() !== expected.type) {
                console.warn(
                    `Colonne '${col.name}' de type '${col.type}' au lieu de '${expected.type}' : données conservées.`
                );
            }
        }
    }

    private createTable(): void {
        this.db.exec(`
        CREATE TABLE IF NOT EXISTS urls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        short_code TEXT UNIQUE NOT NULL,
        original_url TEXT NOT NULL,
        clicks INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    }
    public incrementClicks(shortCode: string): void {
        const statement = this.db.prepare('UPDATE urls SET clicks = clicks + 1 WHERE short_code = ?');
        statement.run(shortCode)
    }
    public getAllUrls(): UrlRow[] {
    const stmt = this.db.prepare('SELECT * FROM urls ORDER BY id DESC LIMIT 20');
    return stmt.all() as UrlRow[];
    }

    // Methode for database access and manipulation
    public existsByCode(shortCode: string): boolean {
        const stmt = this.db.prepare('SELECT 1 FROM urls WHERE short_code = ?');
        return Boolean(stmt.get(shortCode))
    }

    public insertUrl(shortCode: string, originalUrl: String): void {
        const stmt = this.db.prepare('INSERT INTO urls (short_code, original_url) values (?, ?)')
        stmt.run(shortCode, originalUrl)

    }

    public findByCode(shortCode: string): string | null {
    const stmt = this.db.prepare('SELECT original_url FROM urls WHERE short_code = ?');
    const row = stmt.get(shortCode) as Pick<UrlRow, 'original_url'> | undefined;
    return row ? row.original_url : null;
    }
}
