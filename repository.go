package main

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"strings"
	"time"
)

// ======================================
// MODELS
// ======================================

type User struct {
	ID           int    `json:"id"`
	Username     string `json:"username"`
	PasswordHash string `json:"-"`
	Preferences  string `json:"preferences"`
}

type RecipeRecord struct {
	ID        int       `json:"id"`
	UserID    int       `json:"user_id"`
	QueryType string    `json:"query_type"`
	QueryText string    `json:"query_text"`
	Result    string    `json:"result"`
	CreatedAt time.Time `json:"created_at"`
}

type RecipeData struct {
	Title           string   `json:"title"`
	Description     string   `json:"description"`
	Category        string   `json:"category"`
	Ingredients     []string `json:"ingredients"`
	Instructions    []string `json:"instructions"`
	Calories        int      `json:"calories"`
	PrepTimeMinutes int      `json:"prep_time_minutes"`
	Difficulty      string   `json:"difficulty"`
}

type Repository struct {
	db *sql.DB
}

func NewRepository(db *sql.DB) *Repository {
	return &Repository{db: db}
}

// ======================================
// DATABASE SCHEMA (SQLite)
// ======================================

func (r *Repository) InitSchema() error {
	queries := []string{
		`PRAGMA foreign_keys = ON;`,

		// Users
		`CREATE TABLE IF NOT EXISTS users (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			username TEXT UNIQUE NOT NULL,
			password_hash TEXT NOT NULL,
			preferences TEXT DEFAULT ''
		);`,

		// User history
		`CREATE TABLE IF NOT EXISTS user_history (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			user_id INTEGER NOT NULL
				REFERENCES users(id) ON DELETE CASCADE,
			query_type TEXT NOT NULL,
			query_text TEXT NOT NULL,
			result TEXT NOT NULL,
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP
		);`,

		// Daily recipes
		`CREATE TABLE IF NOT EXISTS daily_recipes (
			date TEXT PRIMARY KEY,
			recipe TEXT NOT NULL
		);`,

		// Generated recipes
		`CREATE TABLE IF NOT EXISTS recipes (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
			title TEXT NOT NULL,
			description TEXT DEFAULT '',
			category TEXT DEFAULT '',
			ingredients TEXT DEFAULT '[]',
			instructions TEXT DEFAULT '',
			calories INTEGER,
			prep_time_minutes INTEGER,
			difficulty TEXT DEFAULT '',
			source TEXT DEFAULT 'gemini',
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP
		);`,

		// Recipe images
		`CREATE TABLE IF NOT EXISTS recipe_images (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			recipe_id INTEGER NOT NULL
				REFERENCES recipes(id) ON DELETE CASCADE,
			external_meal_id TEXT DEFAULT '',
			openverse_id TEXT DEFAULT '',
			image_title TEXT DEFAULT '',
			image_url TEXT NOT NULL,
			source TEXT NOT NULL,
			match_type TEXT DEFAULT '',
			creator TEXT DEFAULT '',
			creator_url TEXT DEFAULT '',
			license TEXT DEFAULT '',
			license_version TEXT DEFAULT '',
			license_url TEXT DEFAULT '',
			attribution TEXT DEFAULT '',
			foreign_landing_url TEXT DEFAULT '',
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
			UNIQUE(recipe_id, image_url)
		);`,

		// Favorites
		`CREATE TABLE IF NOT EXISTS favorites (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			user_id INTEGER NOT NULL
				REFERENCES users(id) ON DELETE CASCADE,
			recipe_id INTEGER NOT NULL
				REFERENCES recipes(id) ON DELETE CASCADE,
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
			UNIQUE(user_id, recipe_id)
		);`,

		// Indexes
		`CREATE INDEX IF NOT EXISTS idx_user_history_user_created
			ON user_history(user_id, created_at DESC);`,

		`CREATE INDEX IF NOT EXISTS idx_recipes_category
			ON recipes(category);`,

		`CREATE INDEX IF NOT EXISTS idx_recipe_images_recipe
			ON recipe_images(recipe_id);`,

		`CREATE INDEX IF NOT EXISTS idx_favorites_user
			ON favorites(user_id);`,
	}

	for _, query := range queries {
		if _, err := r.db.Exec(query); err != nil {
			return fmt.Errorf("database schema error: %w", err)
		}
	}

	return nil
}

// ======================================
// USERS
// ======================================

func (r *Repository) CreateUser(
	username, passwordHash, preferences string,
) (int64, error) {
	res, err := r.db.Exec(
		`INSERT INTO users (username, password_hash, preferences)
		VALUES (?, ?, ?)`,
		username,
		passwordHash,
		preferences,
	)
	if err != nil {
		return 0, err
	}

	return res.LastInsertId()
}

func (r *Repository) GetUserByUsername(username string) (*User, error) {
	u := &User{}

	err := r.db.QueryRow(
		`SELECT id, username, password_hash, preferences
		FROM users
		WHERE username = ?`,
		username,
	).Scan(
		&u.ID,
		&u.Username,
		&u.PasswordHash,
		&u.Preferences,
	)
	if err != nil {
		return nil, err
	}

	return u, nil
}

func (r *Repository) GetUserByID(id int) (*User, error) {
	u := &User{}

	err := r.db.QueryRow(
		`SELECT id, username, password_hash, preferences
		FROM users
		WHERE id = ?`,
		id,
	).Scan(
		&u.ID,
		&u.Username,
		&u.PasswordHash,
		&u.Preferences,
	)
	if err != nil {
		return nil, err
	}

	return u, nil
}

// ======================================
// UPDATE USER PREFERENCES
// ======================================

func (r *Repository) UpdateUserPreferences(
	userID int,
	preferences string,
) error {
	result, err := r.db.Exec(
		`UPDATE users
		SET preferences = ?
		WHERE id = ?`,
		preferences,
		userID,
	)
	if err != nil {
		return fmt.Errorf("update user preferences: %w", err)
	}

	affected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if affected == 0 {
		return sql.ErrNoRows
	}

	return nil
}

// ======================================
// USER HISTORY
// ======================================

func (r *Repository) SaveHistory(
	userID int,
	queryType, queryText, result string,
) error {
	_, err := r.db.Exec(
		`INSERT INTO user_history (user_id, query_type, query_text, result)
		VALUES (?, ?, ?, ?)`,
		userID,
		queryType,
		queryText,
		result,
	)

	return err
}

func (r *Repository) GetUserRecentQueries(
	userID int,
	limit int,
) ([]string, error) {
	if limit <= 0 {
		limit = 5
	}

	rows, err := r.db.Query(
		`SELECT query_text
		FROM user_history
		WHERE user_id = ?
		  AND query_type IN ('ingredients', 'dish_name')
		ORDER BY created_at DESC
		LIMIT ?`,
		userID,
		limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	queries := make([]string, 0)
	for rows.Next() {
		var query string
		if err := rows.Scan(&query); err != nil {
			return nil, err
		}
		queries = append(queries, query)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return queries, nil
}

// ======================================
// DAILY RECIPES
// ======================================

func (r *Repository) GetDailyRecipe(date string) (string, error) {
	var recipe string

	err := r.db.QueryRow(
		`SELECT recipe
		FROM daily_recipes
		WHERE date = ?`,
		date,
	).Scan(&recipe)

	return recipe, err
}

func (r *Repository) SaveDailyRecipe(date, recipe string) error {
	_, err := r.db.Exec(
		`INSERT INTO daily_recipes (date, recipe)
		VALUES (?, ?)
		ON CONFLICT (date)
		DO UPDATE SET recipe = excluded.recipe`,
		date,
		recipe,
	)

	return err
}

// ======================================
// RECIPES
// ======================================

func (r *Repository) SaveRecipe(
	userID int,
	recipe RecipeData,
) (int64, error) {
	ingredientsJSON, err := json.Marshal(recipe.Ingredients)
	if err != nil {
		return 0, fmt.Errorf("encode ingredients: %w", err)
	}

	instructionsJSON, err := json.Marshal(recipe.Instructions)
	if err != nil {
		return 0, fmt.Errorf("encode instructions: %w", err)
	}

	res, err := r.db.Exec(
		`INSERT INTO recipes (
			user_id,
			title,
			description,
			category,
			ingredients,
			instructions,
			calories,
			prep_time_minutes,
			difficulty,
			source
		)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'gemini')`,
		userID,
		recipe.Title,
		recipe.Description,
		recipe.Category,
		string(ingredientsJSON),
		string(instructionsJSON),
		recipe.Calories,
		recipe.PrepTimeMinutes,
		recipe.Difficulty,
	)
	if err != nil {
		return 0, fmt.Errorf("save recipe: %w", err)
	}

	return res.LastInsertId()
}

// ======================================
// RECIPE IMAGES
// ======================================

func (r *Repository) SaveRecipeImage(
	recipeID int64,
	image *ImageResponse,
) error {
	if image == nil {
		return errorsNewImageNil()
	}

	if strings.TrimSpace(image.ImageURL) == "" {
		return fmt.Errorf("image URL is empty")
	}

	_, err := r.db.Exec(
		`INSERT INTO recipe_images (
			recipe_id,
			external_meal_id,
			openverse_id,
			image_title,
			image_url,
			source,
			match_type,
			creator,
			creator_url,
			license,
			license_version,
			license_url,
			attribution,
			foreign_landing_url
		)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT (recipe_id, image_url)
		DO UPDATE SET
			external_meal_id = excluded.external_meal_id,
			openverse_id = excluded.openverse_id,
			image_title = excluded.image_title,
			source = excluded.source,
			match_type = excluded.match_type,
			creator = excluded.creator,
			creator_url = excluded.creator_url,
			license = excluded.license,
			license_version = excluded.license_version,
			license_url = excluded.license_url,
			attribution = excluded.attribution,
			foreign_landing_url = excluded.foreign_landing_url`,
		recipeID,
		image.ExternalMealID,
		image.OpenverseID,
		image.ImageTitle,
		image.ImageURL,
		image.Source,
		image.MatchType,
		image.Creator,
		image.CreatorURL,
		image.License,
		image.LicenseVersion,
		image.LicenseURL,
		image.Attribution,
		image.LandingURL,
	)
	if err != nil {
		return fmt.Errorf("save recipe image: %w", err)
	}

	return nil
}

func errorsNewImageNil() error {
	return fmt.Errorf("image response is nil")
}

// ======================================
// STORED RECIPE MODEL
// ======================================

type StoredRecipe struct {
	ID int64 `json:"id"`

	RecipeData

	ImageURL       string `json:"image_url"`
	ImageSource    string `json:"image_source"`
	ImageTitle     string `json:"image_title,omitempty"`
	ImageMatchType string `json:"image_match_type,omitempty"`

	ImageCreator    string `json:"image_creator,omitempty"`
	ImageCreatorURL string `json:"image_creator_url,omitempty"`

	ImageLicense        string `json:"image_license,omitempty"`
	ImageLicenseVersion string `json:"image_license_version,omitempty"`
	ImageLicenseURL     string `json:"image_license_url,omitempty"`

	ImageAttribution string `json:"image_attribution,omitempty"`
	ImageLandingURL  string `json:"image_landing_url,omitempty"`

	CreatedAt time.Time `json:"created_at"`
}

// ======================================
// GET POPULAR RECIPES
// ======================================

func (r *Repository) GetPopularRecipes(
	userID int,
	limit int,
) ([]StoredRecipe, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}

	rows, err := r.db.Query(`
		SELECT
			r.id,
			r.title,
			r.description,
			r.category,
			COALESCE(r.ingredients, '[]'),
			COALESCE(r.instructions, '[]'),
			COALESCE(r.calories, 0),
			COALESCE(r.prep_time_minutes, 0),
			COALESCE(r.difficulty, ''),

			COALESCE(ri.image_url, ''),
			COALESCE(ri.source, ''),
			COALESCE(ri.image_title, ''),
			COALESCE(ri.match_type, ''),

			COALESCE(ri.creator, ''),
			COALESCE(ri.creator_url, ''),

			COALESCE(ri.license, ''),
			COALESCE(ri.license_version, ''),
			COALESCE(ri.license_url, ''),

			COALESCE(ri.attribution, ''),
			COALESCE(ri.foreign_landing_url, ''),

			r.created_at
		FROM recipes r
		LEFT JOIN (
			SELECT
				recipe_id,
				image_url,
				source,
				image_title,
				match_type,
				creator,
				creator_url,
				license,
				license_version,
				license_url,
				attribution,
				foreign_landing_url,
				ROW_NUMBER() OVER (
					PARTITION BY recipe_id
					ORDER BY created_at DESC, id DESC
				) AS rn
			FROM recipe_images
		) ri ON ri.recipe_id = r.id AND ri.rn = 1
		WHERE r.user_id = ?
		ORDER BY r.created_at DESC
		LIMIT ?
	`, userID, limit)
	if err != nil {
		return nil, fmt.Errorf("get popular recipes: %w", err)
	}
	defer rows.Close()

	recipes := make([]StoredRecipe, 0)
	for rows.Next() {
		var recipe StoredRecipe
		var ingredientsJSON string
		var instructionsJSON string

		err := rows.Scan(
			&recipe.ID,
			&recipe.Title,
			&recipe.Description,
			&recipe.Category,
			&ingredientsJSON,
			&instructionsJSON,
			&recipe.Calories,
			&recipe.PrepTimeMinutes,
			&recipe.Difficulty,

			&recipe.ImageURL,
			&recipe.ImageSource,
			&recipe.ImageTitle,
			&recipe.ImageMatchType,

			&recipe.ImageCreator,
			&recipe.ImageCreatorURL,

			&recipe.ImageLicense,
			&recipe.ImageLicenseVersion,
			&recipe.ImageLicenseURL,

			&recipe.ImageAttribution,
			&recipe.ImageLandingURL,

			&recipe.CreatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("scan recipe: %w", err)
		}

		if strings.TrimSpace(ingredientsJSON) == "" {
			ingredientsJSON = "[]"
		}
		if err := json.Unmarshal([]byte(ingredientsJSON), &recipe.Ingredients); err != nil {
			return nil, fmt.Errorf("decode recipe ingredients: %w", err)
		}

		if strings.TrimSpace(instructionsJSON) == "" {
			instructionsJSON = "[]"
		}
		if err := json.Unmarshal([]byte(instructionsJSON), &recipe.Instructions); err != nil {
			return nil, fmt.Errorf("decode recipe instructions: %w", err)
		}

		recipes = append(recipes, recipe)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return recipes, nil
}
