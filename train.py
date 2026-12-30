import json
import os
import pandas as pd
import numpy as np
from sklearn.linear_model import Ridge
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error

base_dir = os.path.dirname(os.path.abspath(__file__))
csv_path = os.path.join(base_dir, "data", "movies.csv")

df = pd.read_csv(csv_path)

ids = []
for link in df["movie_imdb_link"]:
    if pd.isna(link):
        ids.append(None)
    else:
        part = str(link).split("/title/")
        if len(part) > 1:
            code = part[1].split("/")[0]
            if code.startswith("tt"):
                ids.append(code)
            else:
                ids.append(None)
        else:
            ids.append(None)
df["id"] = ids

df = df.dropna(subset=["title_year", "duration", "genres", "imdb_score", "id", "movie_title"])
df = df.drop_duplicates("id").copy()

clean_rows = []
for i in range(len(df)):
    row = df.iloc[i]
    if row["duration"] <= 0:
        continue
    if row["imdb_score"] < 0 or row["imdb_score"] > 10:
        continue
    if "TV Show" in str(row["genres"]):
        continue
    clean_rows.append(i)
df = df.iloc[clean_rows].copy()

df["title_year"] = df["title_year"].astype(int)

# train
train_mask = df["title_year"] < 2010
test_mask = df["title_year"] >= 2010

genres_df = df["genres"].str.get_dummies("|")
good_cols = []
for col in genres_df.columns:
    if genres_df.loc[train_mask, col].sum() > 0:
        good_cols.append(col)

X = genres_df[good_cols].copy()
X["year"] = df["title_year"]
X["runtime"] = df["duration"]
y = df["imdb_score"]

X_train = X[train_mask]
y_train = y[train_mask]
X_test = X[test_mask]
y_test = y[test_mask]

print(len(df), df["title_year"].min(), df["title_year"].max(), len(X_train), len(X_test), y_test.mean())

def tree_to_list(t):
    a = t.tree_
    result = []
    for i in range(a.node_count):
        if a.children_left[i] >= 0:
            node = [int(a.feature[i]), float(a.threshold[i]), int(a.children_left[i]), int(a.children_right[i])]
            result.append(node)
        else:
            val = float(a.value[i, 0, 0])
            result.append(val)
    return result

models_data = {}
models_data["features"] = list(X.columns)
models_data["mean"] = float(y_train.mean())

mae_scores = {}

# 1. Mean
mean_val = y_train.mean()
pred_mean = [mean_val] * len(y_test)
mae_scores["Mean"] = round(mean_absolute_error(y_test, pred_mean), 4)
df.loc[test_mask, "Mean"] = np.round(pred_mean, 4)

# 2. Ridge
ridge = Ridge()
ridge.fit(X_train, y_train)
pred_ridge = ridge.predict(X_test)
models_data["ridge"] = [float(ridge.intercept_), ridge.coef_.tolist()]
mae_scores["Ridge"] = round(mean_absolute_error(y_test, pred_ridge), 4)
df.loc[test_mask, "Ridge"] = np.round(pred_ridge, 4)

# 3. Forest
rf = RandomForestRegressor(n_estimators=120, min_samples_leaf=8, random_state=42)
rf.fit(X_train, y_train)
pred_rf = rf.predict(X_test)
forest_trees = []
for est in rf.estimators_:
    forest_trees.append(tree_to_list(est))
models_data["forest"] = forest_trees
mae_scores["Forest"] = round(mean_absolute_error(y_test, pred_rf), 4)
df.loc[test_mask, "Forest"] = np.round(pred_rf, 4)

# 4. Boosting
gb = GradientBoostingRegressor(n_estimators=80, max_depth=2, random_state=42)
gb.fit(X_train, y_train)
pred_gb = gb.predict(X_test)
boost_trees = []
for est in gb.estimators_:
    boost_trees.append(tree_to_list(est[0]))
models_data["boost"] = [float(gb.init_.constant_[0, 0]), float(gb.learning_rate), boost_trees]
mae_scores["Boosting"] = round(mean_absolute_error(y_test, pred_gb), 4)
df.loc[test_mask, "Boosting"] = np.round(pred_gb, 4)

print(mae_scores)

titles = []
for t in df["movie_title"]:
    titles.append(str(t).strip())
df["movie_title"] = titles

df = df.sort_values(["title_year", "imdb_score"], ascending=False)

cols_to_save = ["movie_title", "title_year", "genres", "duration", "imdb_score", "id", "Mean", "Ridge", "Forest", "Boosting"]
docs_dir = os.path.join(base_dir, "docs")
os.makedirs(docs_dir, exist_ok=True)

data_path = os.path.join(docs_dir, "data.json")
df[cols_to_save].to_json(data_path, orient="values", force_ascii=False)

models_path = os.path.join(docs_dir, "models.json")
f = open(models_path, "w", encoding="utf-8")
f.write(json.dumps(models_data))
f.close()