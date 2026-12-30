# 🎬 Film Ratings Explorer

Film Ratings Explorer is a data science and machine learning project
that allows users to explore movie ratings, compare films and predict
IMDb scores based on movie characteristics.

I developed this project to improve my understanding of Python,
data analysis, machine learning and web development.

## Features

- **Predict a Rating** — Estimate a movie rating based on its
  release year, runtime and genres.
- **Compare Films** — Compare two movies, their actual ratings,
  predicted ratings and prediction errors.
- **Tonight's Picks** — Find movies based on genre, available
  time and minimum rating.
- **Explore Data** — Search, filter and sort movies and analyse
  model performance.
- **CSV Export** — Download filtered movie data for further analysis.

## Technologies Used

| Technology | Purpose |
|------------|---------|
| Python | Data processing and model training |
| Pandas | Data cleaning and analysis |
| NumPy | Numerical calculations |
| Scikit-learn | Machine learning |
| HTML | Website structure |
| CSS | Website styling |
| JavaScript | Interactive features and predictions |

## Dataset

The project uses a historical IMDb movie dataset.

| Information | Value |
|-------------|-------|
| Total movies | 4,798 |
| Training movies | 3,360 |
| Testing movies | 1,438 |
| Release years | 1916–2016 |

The dataset was divided into two groups:

- Training data — Movies released before 2010.
- Testing data — Movies released between 2010 and 2016.

This approach allows the models to be evaluated on movies
they did not see during training.

## Machine Learning Models

Three machine learning models were trained and compared
against a mean baseline.

| Model | Mean Absolute Error |
|-------|--------------------|
| Mean Baseline | 0.8756 |
| Ridge Regression | 0.7785 |
| Random Forest | 0.7460 |
| Gradient Boosting | 0.7479 |

Random Forest achieved the lowest Mean Absolute Error
on the testing dataset.

A lower Mean Absolute Error means that predictions are
closer to the actual ratings on average.

## How to Run Locally

1. Download or clone this repository.
2. Open the project folder.
3. Run the following command:

```bash
python run.py
```

The application will open in your default web browser.

The trained models are already included in the repository.

## Training the Models

To install the required Python libraries:

```bash
pip install -r requirements.txt
```

To train the models:

```bash
python train.py
```

## Running Tests

With Node.js installed, run:

```bash
node tests/check.cjs
```

## Project Structure

- `data/` — Original movie dataset with selected columns.
- `docs/` — Website files, processed data and trained models.
- `tests/` — Automated tests.
- `train.py` — Data preparation and model training.
- `run.py` — Local web server.
- `requirements.txt` — Python dependencies.

## What I Learned

- Cleaning and preparing real-world datasets.
- Training and comparing machine learning models.
- Understanding training and testing datasets.
- Evaluating predictions using Mean Absolute Error.
- Connecting Python machine learning models with JavaScript.
- Building an interactive web application.
- Testing and debugging application features.

## Limitations

The models use movie genres, release year and runtime.

Other factors such as actors, directors, production budget
and audience preferences are not included.

The dataset contains historical ratings up to 2016,
which limits predictions for modern movies.

## Future Improvements

- Add more recent movie data.
- Include additional movie characteristics.
- Improve prediction accuracy.
- Integrate a movie API.
- Add more interactive visualisations.

## Data Sources

- [Movie Dataset — Pandas Cookbook](https://github.com/PacktPublishing/Pandas-Cookbook/blob/master/data/movie.csv)
- [Movie Poster Credits](docs/credits.txt)

## Author

**Rostyslav Kozachkov**

[GitHub Profile](https://github.com/Deja-Vu101)
