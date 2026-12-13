import Sqlite, { type Database as SqliteInstance } from 'better-sqlite3';

export interface UrlRow {
    id: number;
    short_code: number;
    original_url: string;
    created_at: string;

}

export class Database {
    private readonly db: SqliteInstance;
    private readonly expectedSchema = ["id", "short_code", "original_url", "created_at"];

    constructor(dbPath: string = "urls.db"){
        this.db = new Sqlite(dbPath)
    }

    public init(){
        const columns = this.db.pragma('table_info(urls)') as Array< {name: string}>;
        const currentNames = columns.map((col) => col.name );
        // verify if database(.db) file is an empty file
        if (currentNames.length ===0 ) {
            this.createTable();
            return;
        }

        const schemaMatches = currentNames.length === this.expectedSchema.length &&
        this.expectedSchema.every((col, index) => currentNames[index] ===col );

        if(!schemaMatches) {
            console.warn("Schema not valid: resetting table 'urls' ")
            this.db.exec('DROP TABLE IF EXISTS urls');
            this.createTable();
        }
    }

    private createTable(): void {
        this.db.exec(`
        CREATE TABLE IF NOT EXISTS urls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        short_code TEXT UNIQUE NOT NULL,
        original_url TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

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